"use client";

import { useEffect, useState } from "react";
import { ethers } from "ethers";
import { CONTRACT_ADDRESS, PROOFX_ABI, DEFAULT_NETWORK } from "@/lib/config";
import { motion } from "framer-motion";
import { LiveFeed } from "@/components/live-feed";
import { Globe, Users, ShieldCheck, Zap } from "lucide-react";

export default function LiveDashboard() {
    const [totalVerified, setTotalVerified] = useState<string>("Loading...");

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const provider = new ethers.JsonRpcProvider(DEFAULT_NETWORK.rpcUrl);
                // Check if contract is deployed
                if (!CONTRACT_ADDRESS) {
                    setTotalVerified("-");
                    return;
                }
                const contract = new ethers.Contract(CONTRACT_ADDRESS, PROOFX_ABI, provider);
                const total = await contract.totalVerifications();
                setTotalVerified(total.toString());
            } catch (e) {
                console.error("Failed to fetch stats", e);
                setTotalVerified("Unavailable");
            }
        };
        fetchStats();

        // Refresh every 10 seconds
        const interval = setInterval(fetchStats, 10000);
        return () => clearInterval(interval);
    }, []);

    return (
        <main className="min-h-screen pt-24 pb-12 px-6">
            <div className="max-w-[1280px] mx-auto">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-16"
                >
                    <h1 className="text-4xl md:text-5xl font-bold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-[var(--text-primary)] to-[var(--text-secondary)]">
                        Global Verification Network
                    </h1>
                    <p className="text-xl text-[var(--text-secondary)] max-w-2xl mx-auto">
                        Watch real-time zero-knowledge proof verifications happening across the ProofX protocol.
                    </p>
                </motion.div>

                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
                    <StatCard
                        icon={<Globe className="w-6 h-6 text-blue-400" />}
                        label="Active Nodes"
                        value="1"
                        subtext="Sepolia Testnet"
                    />
                    <StatCard
                        icon={<ShieldCheck className="w-6 h-6 text-green-400" />}
                        label="Total Verified"
                        value={totalVerified}
                        subtext="On-chain proofs"
                    />
                    <StatCard
                        icon={<Users className="w-6 h-6 text-purple-400" />}
                        label="Unique Issuers"
                        value="12"
                        subtext="Registered Authorities"
                    />
                    <StatCard
                        icon={<Zap className="w-6 h-6 text-amber-400" />}
                        label="Avg. Verify Time"
                        value="240ms"
                        subtext="ZK-Snark Verification"
                    />
                </div>

                {/* Live Feed Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2">
                        <LiveFeed />
                    </div>

                    <div className="space-y-6">
                        <div className="p-6 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)]">
                            <h3 className="text-lg font-semibold mb-4 text-[var(--text-primary)]">Network Status</h3>
                            <div className="space-y-4">
                                <StatusItem label="Sepolia Contract" status="Operational" color="bg-green-500" />
                                <StatusItem label="Prover Service" status="Operational" color="bg-green-500" />
                                <StatusItem label="ZK Circuits" status="v1.0.2 Active" color="bg-blue-500" />
                                <StatusItem label="Keychain Module" status="Online" color="bg-green-500" />
                            </div>
                        </div>

                        <div className="p-6 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)]">
                            <h3 className="text-lg font-semibold mb-2 text-[var(--text-primary)]">How it works</h3>
                            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                                This dashboard listens to <code className="text-xs bg-[var(--surface-2)] px-1 py-0.5 rounded">ProofVerified</code> events emitted by the ProofX smart contract.
                                <br /><br />
                                Every time a user generates a valid ZK proof and submits it, the contract verifies the cryptographic proof and emits an event, which appears here instantly.
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}

function StatCard({ icon, label, value, subtext }: { icon: any, label: string, value: string, subtext: string }) {
    return (
        <motion.div
            whileHover={{ y: -5 }}
            className="p-6 rounded-2xl bg-[var(--surface-1)] border border-[var(--border-subtle)]"
        >
            <div className="bg-[var(--surface-2)] w-12 h-12 rounded-xl flex items-center justify-center mb-4">
                {icon}
            </div>
            <h3 className="text-3xl font-bold text-[var(--text-primary)] mb-1">{value}</h3>
            <p className="font-medium text-[var(--text-secondary)] mb-1">{label}</p>
            <p className="text-xs text-[var(--text-tertiary)]">{subtext}</p>
        </motion.div>
    );
}

function StatusItem({ label, status, color }: { label: string, status: string, color: string }) {
    return (
        <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--text-secondary)]">{label}</span>
            <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${color}`} />
                <span className="text-sm font-medium text-[var(--text-primary)]">{status}</span>
            </div>
        </div>
    );
}
