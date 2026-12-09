"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { KeyRound, ShieldCheck, Layers, X, ExternalLink } from "lucide-react";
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.93, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="w-full max-w-xl rounded-2xl forensic-panel p-6 text-slate-200 border border-sky-500/35 max-h-[92vh] overflow-y-auto shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center">
                  <KeyRound className="w-4 h-4 text-sky-400" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-semibold tracking-wide uppercase font-mono">
                    BYOK Cryptographic Provider Vault
                  </h2>
                  <p className="text-xs text-slate-400">
                    Keys stay strictly in browser localStorage — never persisted in Neon DB.
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Primary Provider Selector with layoutId highlight */}
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
                  Primary Inference Engine
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PROVIDER_CATALOG.map((p) => {
                    const active = draft.primary.provider === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => updatePrimaryProvider(p.id)}
                        className={`relative px-3 py-2.5 rounded-xl border text-left text-xs font-mono transition overflow-hidden ${
                          active
                            ? "border-sky-400 text-white"
                            : "bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700"
                        }`}
                      >
                        {active && (
                          <motion.div
                            layoutId="vault-active-provider"
                            transition={{
                              type: "spring",
                              stiffness: 380,
                              damping: 30
                            }}
                            className="absolute inset-0 bg-sky-500/20"
                          />
                        )}
                        <div className="relative z-10 font-semibold truncate">
                          {p.name}
                        </div>
                        <div className="relative z-10 text-[10px] opacity-70 truncate">
                          {p.defaultModel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {draft.primary.provider !== "heuristic" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-mono text-slate-400">
                        {primaryMeta.name} API Key
                      </label>
                      {primaryMeta.docsUrl && (
                        <a
                          href={primaryMeta.docsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[11px] text-sky-400 hover:underline inline-flex items-center gap-1"
                        >
                          Get Key <ExternalLink className="w-3 h-3" />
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
                      className="w-full rounded-xl bg-slate-950/90 border border-slate-800 px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-mono text-slate-400 mb-1">
                      Model Identifier
                    </label>
                    <input
                      type="text"
                      list="primary-models-list"
                      value={draft.primary.model ?? ""}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          primary: { ...prev.primary, model: e.target.value }
                        }))
                      }
                      placeholder={primaryMeta.defaultModel}
                      className="w-full rounded-xl bg-slate-950/90 border border-slate-800 px-3 py-2 text-xs font-mono text-slate-100 focus:outline-none focus:border-sky-400"
                    />
                    <datalist id="primary-models-list">
                      {primaryMeta.suggestedModels.map((m) => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                  </div>
                </motion.div>
              )}

              {/* Multi-Model Council Consensus Toggle */}
              {draft.primary.provider !== "heuristic" && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Layers className="w-4 h-4 text-amber-400 shrink-0" />
                      <div>
                        <div className="text-xs font-mono font-semibold text-slate-200">
                          Multi-Model Council Consensus (JSD Calibration)
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Cross-examines her words with a 2nd AI model and penalizes epistemic disagreement via Jensen-Shannon Divergence.
                        </div>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={draft.enableCouncil}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          enableCouncil: e.target.checked
                        }))
                      }
                      className="h-4 w-4 accent-sky-400"
                    />
                  </div>

                  {draft.enableCouncil && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-800">
                      <div>
                        <label className="block text-[11px] font-mono text-slate-400 mb-1">
                          2nd Provider
                        </label>
                        <select
                          value={draft.secondary.provider}
                          onChange={(e) =>
                            updateSecondaryProvider(
                              e.target.value as AIProviderId
                            )
                          }
                          className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-2 text-xs font-mono text-slate-200"
                        >
                          {PROVIDER_CATALOG.filter(
                            (p) => p.id !== "heuristic"
                          ).map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono text-slate-400 mb-1">
                          2nd API Key
                        </label>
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
                          placeholder={secondaryMeta.keyPlaceholder}
                          className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-2 text-xs font-mono text-slate-200"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-mono text-slate-400 mb-1">
                          2nd Model
                        </label>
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
                          className="w-full rounded-lg bg-slate-950 border border-slate-800 px-2.5 py-2 text-xs font-mono text-slate-200"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-mono">
                  <ShieldCheck className="w-4 h-4" />
                  <span>ZERO-DB KEY ISOLATION ACTIVE</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-mono text-slate-300 hover:bg-slate-800 transition"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    type="button"
                    onClick={handleSave}
                    className="px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs font-mono transition shadow-[0_0_20px_rgba(56,189,248,0.3)]"
                  >
                    Lock Credentials
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
