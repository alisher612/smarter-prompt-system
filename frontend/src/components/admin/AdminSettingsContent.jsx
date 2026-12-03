"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Settings,
  RefreshCw,
  Save,
  ShieldCheck,
  Globe,
  BrainCircuit,
  Users,
  Gauge,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";
import { toast } from "sonner";

import adminApi from "@/lib/api/adminApi";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

const DEFAULT_SETTINGS = {
  platformName: "",
  platformDescription: "",
  maintenanceMode: false,
  registrationEnabled: true,
  defaultAiModel: "gemini-3.5-flash-lite",
  dailyAiRequestLimit: 100,
  maxPromptLength: 10000,
};

const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none transition-colors placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15";

function ToggleSetting({ title, description, checked, onChange, disabled }) {
  return (
    <div className="flex items-center justify-between gap-5 py-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? "bg-primary" : "bg-border"
        }`}
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-[22px]" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

function SettingsCard({ icon: Icon, title, description, children }) {
  return (
    <Card className="border border-border bg-surface shadow-sm">
      <CardContent className="p-5 sm:p-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Icon size={19} />
          </div>

          <div>
            <h2 className="text-base font-semibold text-foreground">
              {title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {description}
            </p>
          </div>
        </div>

        {children}
      </CardContent>
    </Card>
  );
}

export default function AdminSettingsContent() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchSettings = useCallback(async (signal) => {
    try {
      const response = await adminApi.getPlatformSettings({ signal });

      if (signal?.aborted) return;

      setSettings({
        ...DEFAULT_SETTINGS,
        ...response.data,
      });

      return true;
    } catch (err) {
      if (signal?.aborted || err.name === "AbortError") return;

      setError(err.message || "Unable to load platform settings.");
      return false;
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        fetchSettings(controller.signal);
      }
    });

    return () => controller.abort();
  }, [fetchSettings]);

  const handleChange = (field, value) => {
    setSettings((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    setIsSaving(true);

    try {
      const payload = {
        platformName: settings.platformName,
        platformDescription: settings.platformDescription,
        maintenanceMode: settings.maintenanceMode,
        registrationEnabled: settings.registrationEnabled,
        defaultAiModel: settings.defaultAiModel,
        dailyAiRequestLimit: settings.dailyAiRequestLimit,
        maxPromptLength: settings.maxPromptLength,
      };

      const response = await adminApi.updatePlatformSettings(payload);

      setSettings({
        ...DEFAULT_SETTINGS,
        ...response.data,
      });

      toast.success("Platform settings saved successfully.");
    } catch (err) {
      toast.error(err.message || "Unable to save platform settings.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefresh = async () => {
    setIsLoading(true);
    setError("");

    const success = await fetchSettings();

    if (success) {
      toast.success("Platform settings refreshed.");
    } else {
      toast.error("Unable to refresh platform settings.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <LoaderCircle size={30} className="animate-spin text-primary" />
        <p className="text-sm text-muted">Loading platform settings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-8 text-center">
        <AlertCircle size={32} className="mx-auto text-danger" />
        <h2 className="mt-4 text-lg font-semibold">Settings unavailable</h2>
        <p className="mt-2 text-sm text-muted">{error}</p>
        <Button className="mt-5" onClick={handleRefresh}>
          <RefreshCw size={15} className="mr-2" />
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-7">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Badge variant="primary">
              <Settings size={13} className="mr-1.5" />
              Platform configuration
            </Badge>
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
            System Settings
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Manage platform information, access controls, and AI usage
            configuration.
          </p>
        </div>

        <Button variant="outline" onClick={handleRefresh}>
          <RefreshCw size={15} className="mr-2" />
          Refresh
        </Button>
      </section>

      <form onSubmit={handleSave} className="space-y-6">
        <SettingsCard
          icon={Globe}
          title="Platform Information"
          description="Configure the public identity and description of your platform."
        >
          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Platform name
              </label>
              <input
                type="text"
                required
                maxLength={80}
                className={inputClass}
                value={settings.platformName}
                onChange={(event) =>
                  handleChange("platformName", event.target.value)
                }
                placeholder="Smarter Prompt System"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Platform description
              </label>
              <textarea
                required
                rows={3}
                maxLength={500}
                className={inputClass}
                value={settings.platformDescription}
                onChange={(event) =>
                  handleChange("platformDescription", event.target.value)
                }
                placeholder="Describe your platform..."
              />
            </div>
          </div>
        </SettingsCard>

        <SettingsCard
          icon={ShieldCheck}
          title="Access & Security"
          description="Control platform availability and new user registration."
        >
          <div className="divide-y divide-border">
            <ToggleSetting
              title="Maintenance mode"
              description="Configure whether the platform should enter maintenance mode."
              checked={settings.maintenanceMode}
              onChange={(value) => handleChange("maintenanceMode", value)}
            />

            <ToggleSetting
              title="User registration"
              description="Configure whether new users can register accounts."
              checked={settings.registrationEnabled}
              onChange={(value) => handleChange("registrationEnabled", value)}
            />
          </div>
        </SettingsCard>

        <SettingsCard
          icon={BrainCircuit}
          title="AI Configuration"
          description="Configure the default AI model used by the platform."
        >
          <label className="mb-2 block text-sm font-medium">
            Default AI model
          </label>

          <input
            type="text"
            readOnly
            className={`${inputClass} cursor-not-allowed opacity-75`}
            value={settings.defaultAiModel}
          />

          <p className="mt-2 text-xs text-muted">
            The backend currently allows gemini-3.5-flash-lite as the
            configured default model.
          </p>
        </SettingsCard>

        <SettingsCard
          icon={Gauge}
          title="Usage Limits"
          description="Set platform-wide AI request and prompt length limits."
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Daily AI request limit
              </label>
              <input
                type="number"
                required
                min={1}
                max={10000}
                className={inputClass}
                value={settings.dailyAiRequestLimit}
                onChange={(event) =>
                  handleChange(
                    "dailyAiRequestLimit",
                    Number(event.target.value)
                  )
                }
              />
              <p className="mt-2 text-xs text-muted">
                Allowed range: 1–10,000 requests.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Maximum prompt length
              </label>
              <input
                type="number"
                required
                min={100}
                max={50000}
                className={inputClass}
                value={settings.maxPromptLength}
                onChange={(event) =>
                  handleChange(
                    "maxPromptLength",
                    Number(event.target.value)
                  )
                }
              />
              <p className="mt-2 text-xs text-muted">
                Allowed range: 100–50,000 characters.
              </p>
            </div>
          </div>
        </SettingsCard>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-primary/15 bg-primary/5 p-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Users size={17} className="text-primary" />
              <p className="text-sm font-semibold">Save platform changes</p>
            </div>
            <p className="mt-1 text-xs text-muted">
              Your configuration will be stored in the platform database.
            </p>
          </div>

          <Button type="submit" disabled={isSaving}>
            {isSaving ? (
              <LoaderCircle size={16} className="mr-2 animate-spin" />
            ) : (
              <Save size={16} className="mr-2" />
            )}
            {isSaving ? "Saving..." : "Save changes"}
          </Button>
        </div>

        <p className="text-xs leading-relaxed text-muted">
          Note: These settings are currently being stored and retrieved
          through the backend. Enforcement of maintenance mode, registration
          restrictions, and usage limits will be integrated separately.
        </p>
      </form>
    </div>
  );
}
