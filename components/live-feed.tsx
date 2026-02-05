"use client";

import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, PROOFX_ABI, DEFAULT_NETWORK } from "@/lib/config";
import { ShieldCheck, Activity, Clock, Hash } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface VerificationEvent {
    transactionHash: string;
    signer: string;
    threshold: number;
    verified: boolean;
    timestamp: number;
    formattedTime: string;
}

export function LiveFeed() {
    const [events, setEvents] = useState<VerificationEvent[]>([]);
    const [isConnected, setIsConnected] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let provider: ethers.JsonRpcProvider | ethers.BrowserProvider;
        let contract: ethers.Contract;

        const setupListener = async () => {
            try {
                // Use public RPC for read-only event listening
                // If window.ethereum is available, we could use that, but a static RPC is more reliable for a dashboard
                // that might be viewed without a wallet connected.
                // However, for best compatibility with the user's setup, let's try the configured RPC.

                provider = new ethers.JsonRpcProvider(DEFAULT_NETWORK.rpcUrl);

                // Fallback to browser provider if RPC fails or for potentially better local dev experience if configured? 
                // Actually, strictly using the RPC URL from config is safer for a "Global" dashboard.

                contract = new ethers.Contract(CONTRACT_ADDRESS, PROOFX_ABI, provider);

                // Check if we can connect
                await provider.getNetwork();
                setIsConnected(true);

                // Load recent history
                // Limit to 5 blocks to strictly comply with free tier RPC limits (usually 10 blocks)
                const filter = contract.filters.ProofVerified();
                try {
                    const currentBlock = await provider.getBlockNumber();
                    const fromBlock = currentBlock - 5;
                    const pastEvents = await contract.queryFilter(filter, fromBlock, currentBlock);

                    const formattedPastEvents = pastEvents.reverse().map((event: any) => ({
                        transactionHash: event.transactionHash,
                        signer: event.args[0], // signer
                        threshold: Number(event.args[3]), // threshold
                        verified: event.args[4], // verified
                        timestamp: Number(event.args[5]), // timestamp
                        formattedTime: new Date(Number(event.args[5]) * 1000).toLocaleTimeString(),
                    }));

                    setEvents((prev) => [...formattedPastEvents, ...prev].slice(0, 50));
                } catch (historyError) {
                    console.warn("Failed to load history:", historyError);
                    // Continue even if history fetch fails, so at least live events work
                }

                // Event signature: ProofVerified(signer, submitter, proofHash, threshold, verified, timestamp)
                contract.on("ProofVerified", (signer, submitter, proofHash, threshold, verified, timestamp, event) => {
                    const newEvent: VerificationEvent = {
                        transactionHash: event.log.transactionHash,
                        signer: signer,
                        threshold: Number(threshold),
                        verified: verified,
                        timestamp: Number(timestamp),
                        formattedTime: new Date(Number(timestamp) * 1000).toLocaleTimeString(),
                    };

                    setEvents((prev) => [newEvent, ...prev].slice(0, 50));
                });

            } catch (err) {
                console.error("Failed to setup listener:", err);
                setError("Could not connect to blockchain network.");
            }
        };

        setupListener();

        return () => {
            if (contract) {
                contract.removeAllListeners("ProofVerified");
            }
        };
    }, []);

    return (
        <div className="w-full max-w-2xl mx-auto">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[var(--accent)]" />
                    <h2 className="text-xl font-semibold text-[var(--text-primary)]">Global Verification Feed</h2>
                </div>
                <div className="flex items-center gap-2 text-sm">
                    <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-green-500 animate-pulse" : "bg-red-500"}`} />
                    <span className="text-[var(--text-secondary)]">
                        {isConnected ? "Live Network" : "Connecting..."}
                    </span>
                </div>
            </div>

            {error && (
                <div className="p-4 mb-4 text-sm text-red-400 bg-red-900/10 border border-red-900/20 rounded-lg">
                    {error}
                </div>
            )}

            <div className="space-y-4">
                <AnimatePresence mode="popLayout">
                    {events.length === 0 ? (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="text-center py-12 border border-dashed border-[var(--border-subtle)] rounded-xl"
                        >
                            <p className="text-[var(--text-secondary)]">Waiting for verification events...</p>
                            <p className="text-xs text-[var(--text-tertiary)] mt-2">Submit a proof in the Prototype tab to see it here.</p>
                        </motion.div>
                    ) : (
                        events.map((event) => (
                            <motion.div
                                key={event.transactionHash}
                                initial={{ opacity: 0, y: -20, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="p-4 rounded-xl bg-[var(--surface-1)] border border-[var(--border-subtle)] shadow-sm hover:border-[var(--accent)]/30 transition-colors"
                            >
                                <div className="flex justify-between items-start">
                                    <div className="flex items-start gap-3">
                                        <div className={`p-2 rounded-lg ${event.verified ? "bg-[var(--accent)]/10 text-[var(--accent)]" : "bg-red-500/10 text-red-500"}`}>
                                            {event.verified ? <ShieldCheck className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
                                        </div>
                                        <div>
                                            <p className={`font-medium ${event.verified ? "text-[var(--text-primary)]" : "text-red-400"}`}>
                                                {event.verified ? "Verification Successful" : "Compliance Not Met"}
                                            </p>
                                            <div className="flex items-center gap-2 mt-1 text-sm text-[var(--text-secondary)]">
                                                <span className="font-mono text-xs bg-[var(--surface-2)] px-1.5 py-0.5 rounded">
                                                    {event.signer.slice(0, 6)}...{event.signer.slice(-4)}
                                                </span>
                                                <span>{event.verified ? "proved compliance" : "failed check"}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex flex-col items-end gap-1">
                                        <div className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">
                                            <Clock className="w-3 h-3" />
                                            {event.formattedTime}
                                        </div>
                                        <a
                                            href={`${DEFAULT_NETWORK.blockExplorer}/tx/${event.transactionHash}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
                                        >
                                            <Hash className="w-3 h-3" />
                                            View TX
                                        </a>
                                    </div>
                                </div>
                                <div className="mt-3 flex items-center gap-2 text-xs">
                                    <span className="text-[var(--text-tertiary)]">Type:</span>
                                    <span className="px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/20">
                                        Capital Adequacy
                                    </span>
                                    <span className="text-[var(--text-tertiary)] ml-2">Audit Threshold:</span>
                                    <span className="font-mono text-[var(--text-secondary)]">
                                        {event.threshold.toLocaleString()}
                                    </span>
                                </div>
                            </motion.div>
                        ))
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
