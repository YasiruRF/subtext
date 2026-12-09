"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Check, Lock, X } from "lucide-react";
import {
  PROVIDER_CATALOG,
  type AIProviderId,
  type ProviderCredential
} from "@subtext/ai-router";
import { Button } from "./LabPrimitives";

export interface VaultState {
  primary: ProviderCredential;
  enableCouncil: boolean;
  secondary: ProviderCredential;
}

export const VAULT_STORAGE_KEY = "subtext_byok_vault_v1";

export const DEFAULT_VAULT_STATE: VaultState = {
  primary: {
    provider: "gemini",
    apiKey: "",
    model: "gemini-2.5-flash"
  },
  enableCouncil: false,
  secondary: {
    provider: "openrouter",
    apiKey: "",
    model: "anthropic/claude-3.5-sonnet"
  }
};

interface ProviderVaultModalProps {
  isOpen: boolean;
  onClose: () => void;
  vault: VaultState;
  onSave: (next: VaultState) => void;
}

const FIELD =
  "w-full rounded-field border border-line bg-lab-sunk px-3.5 py-2.5 font-mono text-sm text-fg placeholder:text-fg-faint transition-colors focus:border-signal focus:outline-none";
const LABEL = "mb-2 block text-sm text-fg-muted";

export default function ProviderVaultModal({
  isOpen,
  onClose,
  vault,
  onSave
}: ProviderVaultModalProps) {
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState<VaultState>(vault);

  useEffect(() => {
    setDraft(vault);
  }, [vault, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  const primaryMeta =
    PROVIDER_CATALOG.find((p) => p.id === draft.primary.provider) ??
    PROVIDER_CATALOG[0]!;
  const secondaryMeta =
    PROVIDER_CATALOG.find((p) => p.id === draft.secondary.provider) ??
    PROVIDER_CATALOG[4]!;

  const setProvider = (slot: "primary" | "secondary", id: AIProviderId) => {
    const meta = PROVIDER_CATALOG.find((p) => p.id === id);
    setDraft((prev) => ({
      ...prev,
      [slot]: {
        provider: id,
        apiKey: id === prev[slot].provider ? prev[slot].apiKey : "",
        model: meta?.defaultModel ?? ""
      }
    }));
  };

  const patch = (slot: "primary" | "secondary", next: Partial<ProviderCredential>) =>
    setDraft((prev) => ({ ...prev, [slot]: { ...prev[slot], ...next } }));

  // Backend silently skips the council without a second key; don't let that save.
  const councilMissingKey =
    draft.primary.provider !== "heuristic" &&
    draft.enableCouncil &&
    !draft.secondary.apiKey?.trim();

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-lab/70 backdrop-blur-sm"
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="engine-title"
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-md flex-col border-l border-line bg-lab-raised"
          >
            <div className="flex items-start justify-between border-b border-line px-6 py-5">
              <div>
                <h2 id="engine-title" className="text-xl font-semibold tracking-tight">
                  Engine
                </h2>
                <p className="mt-1 text-sm text-fg-muted">
                  Bring your own key, or run the offline simulator.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="grid h-9 w-9 place-items-center rounded-full text-fg-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
              >
                <X size={18} strokeWidth={1.75} />
              </button>
            </div>

            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
              <fieldset>
                <legend className={LABEL}>Provider</legend>
                <div className="space-y-1.5">
                  {PROVIDER_CATALOG.map((p) => {
                    const active = draft.primary.provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setProvider("primary", p.id)}
                        className={`flex w-full items-center justify-between rounded-surface border px-4 py-3 text-left transition-colors ${
                          active
                            ? "border-signal/50 bg-signal/[0.08]"
                            : "border-line hover:border-line-strong"
                        }`}
                      >
                        <span>
                          <span className="block text-base font-medium">{p.name}</span>
                          <span className="block font-mono text-xs text-fg-muted">
                            {p.defaultModel}
                          </span>
                        </span>
                        {active && <Check size={16} strokeWidth={2} className="text-signal" />}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {draft.primary.provider !== "heuristic" && (
                <>
                  <div>
                    <div className="flex items-center justify-between">
                      <label htmlFor="primary-key" className={LABEL}>
                        {primaryMeta.name} API key
                      </label>
                      {primaryMeta.docsUrl && (
                        <a
                          href={primaryMeta.docsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mb-2 inline-flex items-center gap-1 text-sm text-signal hover:underline"
                        >
                          Get a key <ArrowUpRight size={14} strokeWidth={1.75} />
                        </a>
                      )}
                    </div>
                    <input
                      id="primary-key"
                      type="password"
                      autoComplete="off"
                      value={draft.primary.apiKey}
                      onChange={(e) => patch("primary", { apiKey: e.target.value })}
                      placeholder={primaryMeta.keyPlaceholder}
                      className={FIELD}
                    />
                  </div>

                  <div>
                    <label htmlFor="primary-model" className={LABEL}>
                      Model
                    </label>
                    <input
                      id="primary-model"
                      type="text"
                      list="engine-models"
                      value={draft.primary.model ?? ""}
                      onChange={(e) => patch("primary", { model: e.target.value })}
                      placeholder={primaryMeta.defaultModel}
                      className={FIELD}
                    />
                    <datalist id="engine-models">
                      {primaryMeta.suggestedModels.map((m) => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                  </div>

                  <div className="rounded-surface border border-line p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-base font-medium">Second opinion</p>
                        <p className="mt-1 text-sm text-fg-muted">
                          A second model cross-checks the first. Disagreement lowers confidence.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.enableCouncil}
                        aria-label="Second opinion"
                        onClick={() =>
                          setDraft((prev) => ({ ...prev, enableCouncil: !prev.enableCouncil }))
                        }
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                          draft.enableCouncil ? "bg-signal" : "bg-fg/15"
                        }`}
                      >
                        <span
                          className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-fg transition-transform ${
                            draft.enableCouncil ? "translate-x-[22px]" : "translate-x-0.5"
                          }`}
                        />
                      </button>
                    </div>

                    {draft.enableCouncil && (
                      <div className="mt-5 space-y-4 border-t border-line pt-5">
                        <div className="flex flex-wrap gap-1.5">
                          {PROVIDER_CATALOG.filter((p) => p.id !== "heuristic").map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              aria-pressed={draft.secondary.provider === p.id}
                              onClick={() => setProvider("secondary", p.id)}
                              className={`rounded-full px-3 py-1 text-sm transition-colors ${
                                draft.secondary.provider === p.id
                                  ? "bg-fg text-lab"
                                  : "border border-line text-fg-muted hover:text-fg"
                              }`}
                            >
                              {p.name}
                            </button>
                          ))}
                        </div>
                        <div>
                          <label htmlFor="secondary-key" className={LABEL}>
                            {secondaryMeta.name} API key
                          </label>
                          <input
                            id="secondary-key"
                            type="password"
                            autoComplete="off"
                            value={draft.secondary.apiKey}
                            onChange={(e) => patch("secondary", { apiKey: e.target.value })}
                            placeholder={secondaryMeta.keyPlaceholder}
                            aria-invalid={councilMissingKey}
                            aria-describedby={councilMissingKey ? "secondary-key-error" : undefined}
                            className={FIELD}
                          />
                          {councilMissingKey && (
                            <p id="secondary-key-error" className="mt-2 text-sm text-signal">
                              Add a key for the second model, or switch second opinion off.
                            </p>
                          )}
                        </div>
                        <div>
                          <label htmlFor="secondary-model" className={LABEL}>
                            Model
                          </label>
                          <input
                            id="secondary-model"
                            type="text"
                            value={draft.secondary.model ?? ""}
                            onChange={(e) => patch("secondary", { model: e.target.value })}
                            placeholder={secondaryMeta.defaultModel}
                            className={FIELD}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-line px-6 py-4">
              <span className="inline-flex items-center gap-1.5 text-sm text-fg-muted">
                <Lock size={14} strokeWidth={1.75} />
                Stored in this browser only
              </span>
              <Button
                disabled={councilMissingKey}
                onClick={() => {
                  onSave(draft);
                  onClose();
                }}
              >
                Save
              </Button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
