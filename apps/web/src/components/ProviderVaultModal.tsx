"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  PROVIDER_CATALOG,
  type AIProviderId,
  type ProviderCredential
} from "@subtext/ai-router";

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

export default function ProviderVaultModal({
  isOpen,
  onClose,
  vault,
  onSave
}: ProviderVaultModalProps) {
  const [draft, setDraft] = useState<VaultState>(vault);

  useEffect(() => {
    setDraft(vault);
  }, [vault, isOpen]);

  const primaryMeta =
    PROVIDER_CATALOG.find((p) => p.id === draft.primary.provider) ??
    PROVIDER_CATALOG[0]!;
  const secondaryMeta =
    PROVIDER_CATALOG.find((p) => p.id === draft.secondary.provider) ??
    PROVIDER_CATALOG[4]!;

  const updatePrimaryProvider = (id: AIProviderId) => {
    const meta = PROVIDER_CATALOG.find((p) => p.id === id);
    setDraft((prev) => ({
      ...prev,
      primary: {
        provider: id,
        apiKey: id === prev.primary.provider ? prev.primary.apiKey : "",
        model: meta?.defaultModel ?? ""
      }
    }));
  };

  const updateSecondaryProvider = (id: AIProviderId) => {
    const meta = PROVIDER_CATALOG.find((p) => p.id === id);
    setDraft((prev) => ({
      ...prev,
      secondary: {
        provider: id,
        apiKey: id === prev.secondary.provider ? prev.secondary.apiKey : "",
        model: meta?.defaultModel ?? ""
      }
    }));
  };

  const handleSave = () => {
    onSave(draft);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-end bg-carbon/55 backdrop-blur-[2px]"
        >
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg h-full bg-paper text-ink hairline-l flex flex-col justify-between overflow-y-auto"
          >
            <div>
              {/* Drawer Archival Header */}
              <div className="px-8 py-7 hairline-b flex items-start justify-between">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-muted">
                    APPENDIX A // CLIENT-ONLY BYOK VAULT
                  </div>
                  <h2 className="font-serif text-4xl italic mt-1 leading-none">
                    Inference Calibration
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="font-mono text-xs uppercase tracking-[0.16em] text-ink-muted hover:text-vermilion py-1"
                >
                  [ CLOSE × ]
                </button>
              </div>

              {/* Numbered Swiss Ledger of AI Providers */}
              <div className="px-8 py-6 hairline-b">
                <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted mb-3">
                  01 / SELECT PRIMARY ENGINE
                </div>
                <div className="hairline-t">
                  {PROVIDER_CATALOG.map((p, idx) => {
                    const active = draft.primary.provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => updatePrimaryProvider(p.id)}
                        className={`w-full hairline-b py-3.5 px-3 flex items-center justify-between text-left transition-colors ${
                          active
                            ? "bg-ink text-paper"
                            : "hover:bg-paper-deep text-ink"
                        }`}
                      >
                        <div className="flex items-center gap-3.5">
                          <span className="font-mono text-[10px] opacity-55">
                            0{idx + 1}
                          </span>
                          <span className="font-serif text-2xl leading-none">
                            {p.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-[10px] opacity-65">
                            {p.defaultModel}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              active ? "bg-vermilion" : "bg-transparent"
                            }`}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Credential Inputs */}
              {draft.primary.provider !== "heuristic" && (
                <div className="px-8 py-6 hairline-b space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted">
                        02 / {primaryMeta.name} SECRET KEY
                      </label>
                      {primaryMeta.docsUrl && (
                        <a
                          href={primaryMeta.docsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-[10px] uppercase tracking-[0.14em] text-vermilion hover:underline"
                        >
                          OBTAIN KEY ↗
                        </a>
                      )}
                    </div>
                    <input
                      type="password"
                      value={draft.primary.apiKey}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          primary: { ...prev.primary, apiKey: e.target.value }
                        }))
                      }
                      placeholder={primaryMeta.keyPlaceholder}
                      className="w-full bg-transparent hairline-b py-2.5 font-mono text-sm text-ink placeholder:text-ink/25 focus:outline-none focus:border-vermilion"
                    />
                  </div>

                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.18em] text-ink-muted mb-2">
                      03 / MODEL SLUG
                    </label>
                    <input
                      type="text"
                      list="editorial-models-list"
                      value={draft.primary.model ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          primary: { ...prev.primary, model: e.target.value }
                        }))
                      }
                      placeholder={primaryMeta.defaultModel}
                      className="w-full bg-transparent hairline-b py-2.5 font-mono text-sm text-ink placeholder:text-ink/25 focus:outline-none focus:border-vermilion"
                    />
                    <datalist id="editorial-models-list">
                      {primaryMeta.suggestedModels.map((m) => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                  </div>

                  {/* Multi-Model Council Consensus */}
                  <div className="pt-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink">
                          04 / DUAL-MODEL JSD COUNCIL
                        </div>
                        <p className="text-xs text-ink-muted mt-0.5 max-w-xs">
                          Cross-verifies priors with a second provider and applies Jensen-Shannon Divergence to confidence.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            enableCouncil: !prev.enableCouncil
                          }))
                        }
                        className={`px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] hairline-box transition-colors ${
                          draft.enableCouncil
                            ? "bg-vermilion text-paper border-vermilion"
                            : "text-ink-muted hover:text-ink"
                        }`}
                      >
                        {draft.enableCouncil ? "ENABLED" : "OFF"}
                      </button>
                    </div>

                    {draft.enableCouncil && (
                      <div className="mt-4 pt-4 hairline-t space-y-3">
                        <div className="flex flex-wrap gap-1.5">
                          {PROVIDER_CATALOG.filter(
                            (p) => p.id !== "heuristic"
                          ).map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => updateSecondaryProvider(p.id)}
                              className={`px-2.5 py-1 font-mono text-[10px] uppercase hairline-box ${
                                draft.secondary.provider === p.id
                                  ? "bg-ink text-paper"
                                  : "text-ink-muted"
                              }`}
                            >
                              {p.name}
                            </button>
                          ))}
                        </div>
                        <input
                          type="password"
                          value={draft.secondary.apiKey}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              secondary: {
                                ...prev.secondary,
                                apiKey: e.target.value
                              }
                            }))
                          }
                          placeholder={`2nd Key (${secondaryMeta.keyPlaceholder})`}
                          className="w-full bg-transparent hairline-b py-2 font-mono text-xs text-ink focus:outline-none focus:border-vermilion"
                        />
                        <input
                          type="text"
                          value={draft.secondary.model ?? ""}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              secondary: {
                                ...prev.secondary,
                                model: e.target.value
                              }
                            }))
                          }
                          placeholder={secondaryMeta.defaultModel}
                          className="w-full bg-transparent hairline-b py-2 font-mono text-xs text-ink focus:outline-none focus:border-vermilion"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Guarantee & Seal Action */}
            <div className="px-8 py-6 hairline-t bg-paper-deep/50 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.15em] text-ink-muted">
                LOCALSTORAGE ONLY • ZERO DB LOGS
              </span>
              <button
                type="button"
                onClick={handleSave}
                className="px-6 py-3 bg-ink hover:bg-vermilion text-paper font-mono text-xs uppercase tracking-[0.18em] transition-colors"
              >
                APPLY ENGINE →
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
