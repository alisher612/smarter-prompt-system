
import AIUsage from "../models/AIUsage.js";
import adminSettingsService from "./adminSettingsService.js";
import ApiError from "../utils/ApiError.js";

const getPakistanDateKey = () => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value])
  );

  return `${values.year}-${values.month}-${values.day}`;
};

const reserveRequest = async (userId) => {
  const settings = await adminSettingsService.getSettings();
  const dailyLimit = settings.dailyAiRequestLimit;
  const dateKey = getPakistanDateKey();

  const filter = {
    user: userId,
    dateKey,
    requestCount: { $lt: dailyLimit },
  };

  // Atomically increment an existing usage record.
  let usage = await AIUsage.findOneAndUpdate(
    filter,
    { $inc: { requestCount: 1 } },
    { new: true }
  );

  if (usage) {
    return { dateKey };
  }

  // No existing record: create the first reservation.
  try {
    await AIUsage.create({
      user: userId,
      dateKey,
      requestCount: 1,
    });

    return { dateKey };
  } catch (error) {
    // Another simultaneous request may have created the record.
    if (error.code !== 11000) {
      throw error;
    }
  }

  // Retry against the record created by the concurrent request.
  usage = await AIUsage.findOneAndUpdate(
    filter,
    { $inc: { requestCount: 1 } },
    { new: true }
  );

  if (usage) {
    return { dateKey };
  }

  throw new ApiError(
    429,
    "Daily AI request limit reached. Your limit resets at midnight Pakistan time.",
    [
      {
        field: "dailyAiRequestLimit",
        message: `You have reached your daily limit of ${dailyLimit} AI requests.`,
      },
    ]
  );
};

const releaseRequest = async (userId, dateKey) => {
  await AIUsage.findOneAndUpdate(
    {
      user: userId,
      dateKey,
      requestCount: { $gt: 0 },
    },
    {
      $inc: { requestCount: -1 },
    }
  );
};

const aiUsageService = {
  reserveRequest,
  releaseRequest,
};

export default aiUsageService;
