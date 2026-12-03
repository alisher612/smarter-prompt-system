
import PromptTemplate from "../models/PromptTemplate.js";
import ApiError from "../utils/ApiError.js";
import { assertPromptLength } from "../utils/promptLength.js";
import { USER_ROLES } from "../constants/app.constants.js";

// Escape special regex characters in user search input.
const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Validate that every template placeholder has a matching variable.
const validateTemplatePlaceholders = (promptTemplate, variables = []) => {
    const definedVariables = new Set(
        variables.map((variable) => variable.name)
    );

    const placeholderPattern = /\{\{([a-z][a-z0-9_]*)\}\}/g;

    const placeholders = [
        ...promptTemplate.matchAll(placeholderPattern),
    ];

    // Reject malformed or unmatched placeholder delimiters.
    const remainingTemplate = promptTemplate.replace(
        placeholderPattern,
        ""
    );

    if (
        remainingTemplate.includes("{{") ||
        remainingTemplate.includes("}}")
    ) {
        throw new ApiError(
            400,
            "Template contains an invalid or malformed variable placeholder."
        );
    }

    // Reject placeholders that have no declared variable.
    for (const match of placeholders) {
        const variableName = match[1];

        if (!definedVariables.has(variableName)) {
            throw new ApiError(
                400,
                `Template contains an undeclared variable: ${variableName}.`
            );
        }
    }
};

// Handle MongoDB duplicate key errors.
const handleDuplicateKeyError = (error) => {
    if (error.code === 11000) {
        throw new ApiError(
            409,
            "A prompt template with this slug already exists."
        );
    }

    throw error;
};

// Create a new prompt template.
const createTemplate = async (templateData, createdBy) => {
    await assertPromptLength(templateData.promptTemplate, "Prompt template");

    validateTemplatePlaceholders(
        templateData.promptTemplate,
        templateData.variables
    );

    try {
        const template = await PromptTemplate.create({
            ...templateData,
            createdBy,
        });

        return template;
    } catch (error) {
        handleDuplicateKeyError(error);
    }
};

// Get templates with search, filtering, sorting, and pagination.
const getTemplates = async ({
    search,
    category,
    status,
    featured,
    page = 1,
    limit = 12,
    sort = "newest",
    userRole = USER_ROLES.USER,
}) => {
    const isAdmin = userRole === USER_ROLES.ADMIN;

    const filter = {};

    // Regular users can only browse published templates.
    if (!isAdmin) {
        filter.status = "published";
    } else if (status) {
        filter.status = status;
    }

    if (category) {
        filter.category = category;
    }

    if (featured !== undefined) {
        filter.isFeatured = featured === "true";
    }

    if (search) {
        const searchRegex = new RegExp(escapeRegex(search), "i");

        filter.$or = [
            { title: searchRegex },
            { description: searchRegex },
            { tags: searchRegex },
        ];
    }

    const sortOptions = {
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        popular: { usageCount: -1, createdAt: -1 },
        featured: { isFeatured: -1, createdAt: -1 },
    };

    const skip = (page - 1) * limit;

    const [templates, total] = await Promise.all([
        PromptTemplate.find(filter)
            .select("-__v")
            .populate("createdBy", "name")
            .sort(sortOptions[sort] || sortOptions.newest)
            .skip(skip)
            .limit(limit)
            .lean(),

        PromptTemplate.countDocuments(filter),
    ]);

    return {
        templates,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
            hasNextPage: page * limit < total,
            hasPreviousPage: page > 1,
        },
    };
};

// Get a single template using its slug.
const getTemplateBySlug = async (slug, userRole = USER_ROLES.USER) => {
    const filter = { slug };

    if (userRole !== USER_ROLES.ADMIN) {
        filter.status = "published";
    }

    const template = await PromptTemplate.findOne(filter)
        .select("-__v")
        .populate("createdBy", "name")
        .lean();

    if (!template) {
        throw new ApiError(404, "Prompt template not found.");
    }

    return template;
};

// Update an existing template.
const updateTemplate = async (slug, updateData) => {
    const template = await PromptTemplate.findOne({ slug });

    if (!template) {
        throw new ApiError(404, "Prompt template not found.");
    }

    Object.assign(template, updateData);

    await assertPromptLength(template.promptTemplate, "Prompt template");

    // Validate the complete updated template.
    validateTemplatePlaceholders(
        template.promptTemplate,
        template.variables
    );

    try {
        await template.save();
    } catch (error) {
        handleDuplicateKeyError(error);
    }

    return template;
};

// Delete an existing template.
const deleteTemplate = async (slug) => {
    const template = await PromptTemplate.findOneAndDelete({ slug });

    if (!template) {
        throw new ApiError(404, "Prompt template not found.");
    }

    return {
        deleted: true,
        slug: template.slug,
    };
};

// Substitute template variables and increment usage count.
const useTemplate = async (slug, suppliedValues = {}) => {
    if (
        !suppliedValues ||
        typeof suppliedValues !== "object" ||
        Array.isArray(suppliedValues)
    ) {
        throw new ApiError(400, "Template variables must be an object.");
    }

    const template = await PromptTemplate.findOne({
        slug,
        status: "published",
    }).lean();

    if (!template) {
        throw new ApiError(404, "Prompt template not found.");
    }

    // Validate stored placeholders before processing variables.
    validateTemplatePlaceholders(
        template.promptTemplate,
        template.variables
    );

    const definedVariables = new Map(
        template.variables.map((variable) => [
            variable.name,
            variable,
        ])
    );

    // Reject variables that are not defined by the template.
    for (const suppliedName of Object.keys(suppliedValues)) {
        if (!definedVariables.has(suppliedName)) {
            throw new ApiError(
                400,
                `Unknown template variable: ${suppliedName}.`
            );
        }
    }

    const resolvedValues = {};

    // Resolve supplied values, defaults, and required variables.
    for (const [name, variable] of definedVariables) {
        const suppliedValue = suppliedValues[name];

        if (suppliedValue !== undefined) {
            if (
                typeof suppliedValue !== "string" ||
                !suppliedValue.trim()
            ) {
                throw new ApiError(
                    400,
                    `Variable "${name}" must contain a non-empty string.`
                );
            }

            resolvedValues[name] = suppliedValue;
            continue;
        }

        if (variable.defaultValue) {
            resolvedValues[name] = variable.defaultValue;
            continue;
        }

        if (variable.required) {
            throw new ApiError(
                400,
                `Required template variable "${name}" is missing.`
            );
        }

        resolvedValues[name] = "";
    }

    // Replace placeholders in a single pass.
    // This prevents variable values from being substituted recursively.
    const generatedPrompt = template.promptTemplate.replace(
        /\{\{([a-z][a-z0-9_]*)\}\}/g,
        (placeholder, variableName) => {
            return resolvedValues[variableName] ?? placeholder;
        }
    );

    await assertPromptLength(generatedPrompt, "Generated prompt");

    // Increment usage atomically to prevent lost updates.
    const updatedTemplate = await PromptTemplate.findOneAndUpdate(
        {
            _id: template._id,
            status: "published",
        },
        {
            $inc: { usageCount: 1 },
        },
        {
            returnDocument: "after",
        }
    ).select("usageCount");

    if (!updatedTemplate) {
        throw new ApiError(404, "Prompt template is no longer available.");
    }

    return {
        templateId: template._id,
        title: template.title,
        generatedPrompt,
        usageCount: updatedTemplate.usageCount,
    };
};

const promptTemplateService = {
    createTemplate,
    getTemplates,
    getTemplateBySlug,
    updateTemplate,
    deleteTemplate,
    useTemplate,
};

export default promptTemplateService;
