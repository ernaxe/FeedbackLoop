import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatUSDC, formatDistanceToNow, shortAddr } from "./utils";
import { parseEther } from "viem";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "createCampaign", type: "function", stateMutability: "payable", inputs: [{ name: "title", type: "string" }, { name: "question", type: "string" }, { name: "maxFeedbacks", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "submitFeedback", type: "function", stateMutability: "nonpayable", inputs: [{ name: "campaignId", type: "uint256" }, { name: "content", type: "string" }, { name: "rating", type: "uint8" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "getCampaign", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "creator", type: "address" }, { name: "title", type: "string" }, { name: "question", type: "string" }, { name: "rewardPerFeedback", type: "uint256" }, { name: "maxFeedbacks", type: "uint256" }, { name: "collected", type: "uint256" }, { name: "active", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getFeedback", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "anonId", type: "bytes32" }, { name: "campaignId", type: "uint256" }, { name: "content", type: "string" }, { name: "rating", type: "uint8" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getMyCampaigns", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "hasGiven", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalCampaigns", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
  { name: "totalFeedbacks", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#38bdf8";
const STARS = ["", "⭐", "⭐⭐", "⭐⭐⭐", "⭐⭐⭐⭐", "⭐⭐⭐⭐⭐"];

function CampaignCard({ id, address, onRefetch }: { id: bigint; address?: string; onRefetch: () => void }) {
  const [feedback, setFeedback] = useState("");
  const [rating, setRating] = useState(5);
  const { data: campaign, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "getCampaign", args: [id] });
  const { data: given } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasGiven", args: id !== undefined && address ? [id, address as `0x${string}`] : undefined, query: { enabled: !!address } });
  const { writeContract, isPending } = useWriteContract();
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  useEffect(() => { if (isSuccess) { refetch(); onRefetch(); setFeedback(""); } }, [isSuccess]);
  if (!campaign) return null;
  const c = campaign as any;
  const progress = Number(c.maxFeedbacks) > 0 ? (Number(c.collected) / Number(c.maxFeedbacks)) * 100 : 0;

  return (
    <div style={{ background: "#1e293b", borderRadius: 10, padding: "14px 16px", marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
        <span style={{ color: "#e2e8f0", fontWeight: 700, fontSize: 14 }}>{c.title}</span>
        <span style={{ fontSize: 11, color: c.active ? ACCENT : "#64748b" }}>{c.active ? "🟢 Open" : "🔴 Full"}</span>
      </div>
      <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8, fontStyle: "italic" }}>"{c.question}"</div>
      <div style={{ background: "#334155", borderRadius: 4, height: 4, marginBottom: 6 }}>
        <div style={{ width: `${progress}%`, height: "100%", background: ACCENT, borderRadius: 4 }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
        <span style={{ fontSize: 11, color: "#64748b" }}>{c.collected.toString()} / {c.maxFeedbacks.toString()} responses</span>
        {Number(c.rewardPerFeedback) > 0 && <span style={{ fontSize: 11, color: ACCENT }}>Reward: {formatUSDC(c.rewardPerFeedback)} USDC</span>}
      </div>
      {c.active && !given && address && address.toLowerCase() !== c.creator.toLowerCase() ? (
        <div>
          <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
            {[1,2,3,4,5].map(s => (
              <button key={s} onClick={() => setRating(s)} style={{ fontSize: 18, background: "none", border: "none", cursor: "pointer", opacity: rating >= s ? 1 : 0.3 }}>⭐</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={feedback} onChange={e => setFeedback(e.target.value)} placeholder="Your feedback..." style={{ flex: 1, background: "#0f172a", border: "1px solid #334155", borderRadius: 6, padding: "7px 10px", color: "#e2e8f0", fontSize: 12 }} />
            <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "submitFeedback", args: [id, feedback, rating as any] }, { onSuccess: h => setTxHash(h) })} disabled={!feedback || isPending} style={{ padding: "7px 14px", background: ACCENT, color: "#000", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Submit</button>
          </div>
        </div>
      ) : given ? <span style={{ fontSize: 12, color: "#4ade80" }}>✅ You submitted feedback</span> : null}
    </div>
  );
}

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"feed" | "create">("feed");
  const [campaignId, setCampaignId] = useState("0");
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [maxF, setMaxF] = useState(10);
  const [budget, setBudget] = useState("0.01");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalCampaigns" });
  const { data: myIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyCampaigns", query: { enabled: !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchMy(); setTitle(""); setQuestion(""); setTxHash(undefined); setTab("feed"); } }, [isSuccess]);

  const totalNum = Number(total ?? 0);
  const ids = Array.from({ length: Math.min(totalNum, 10) }, (_, i) => BigInt(totalNum - 1 - i));

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>🔄 FeedbackLoop</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} campaigns</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["feed", "create"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: tab === t ? "#000" : "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "feed" ? "Campaigns" : "Create Campaign"}
            </button>
          ))}
        </div>

        {tab === "feed" && (
          ids.length === 0 ? <div style={{ textAlign: "center", color: "#64748b", padding: 40 }}>No campaigns yet.</div> :
            ids.map(id => <CampaignCard key={id.toString()} id={id} address={address} onRefetch={refetch} />)
        )}

        {tab === "create" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Campaign title..." style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 10 }} />
                <textarea value={question} onChange={e => setQuestion(e.target.value)} placeholder="What do you want feedback on?" rows={2} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, resize: "vertical", boxSizing: "border-box", marginBottom: 10 }} />
                <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Max responses: <span style={{ color: ACCENT }}>{maxF}</span></div>
                    <input type="range" min={1} max={100} value={maxF} onChange={e => setMaxF(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: "#94a3b8", fontSize: 12, marginBottom: 4 }}>Total budget (USDC)</div>
                    <input value={budget} onChange={e => setBudget(e.target.value)} type="number" step="0.001" style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "9px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box" }} />
                  </div>
                </div>
                {parseFloat(budget) > 0 && <div style={{ fontSize: 12, color: ACCENT, marginBottom: 10 }}>{(parseFloat(budget) / maxF).toFixed(4)} USDC per response</div>}
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createCampaign", args: [title, question, BigInt(maxF)], value: parseEther(budget) }, { onSuccess: h => setTxHash(h) })} disabled={!title || !question || isPending} style={{ width: "100%", padding: 12, background: title && question ? ACCENT : "#334155", color: "#000", border: "none", borderRadius: 8, cursor: title && question ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Creating..." : isSuccess ? "✅ Campaign Created!" : "🔄 Create Campaign"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
