'use client';
import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, User } from 'lucide-react';

interface Message { role: 'user' | 'bot'; text: string; }

const KNOWLEDGE: { patterns: string[]; answer: string }[] = [
  { patterns: ['what is kilowattx', 'about kilowattx', 'tell me about', 'what does kilowattx do', 'explain kilowattx', 'platform overview'], answer: 'KilowattX is a decentralized energy platform that combines IoT smart metering, blockchain transparency, and community solar collaboration to make clean energy accessible, verifiable, and profitable across Africa. We track 150MW+ of energy capacity with 91+ verified solar partners.' },
  { patterns: ['how to sign up', 'create account', 'register', 'get started', 'how do i join', 'sign up'], answer: 'To get started: Visit the Dashboard page and click "Create Your Personal Home". Fill in your name, email, phone, address, meter number, and household size. Your account is created instantly and you receive a welcome email. It is completely free!' },
  { patterns: ['technician', 'become a technician', 'work as technician', 'technician signup', 'kyc', 'verify'], answer: 'To become a KilowattX technician: Click "Become a Technician" in the navigation. You need to provide your National ID for KYC verification. Our admin team reviews applications within 24-48 hours. Once approved, you can access jobs, submit quotes, and earn via M-Pesa. A 15% platform fee applies.' },
  { patterns: ['carbon vault', 'carbon credit', 'carbon', 'co2', 'emissions'], answer: 'The Carbon Vault aggregates clean energy contributions from users into verified, tradeable carbon credits. Your smart meter tracks every kWh of clean energy, which is verified on-chain and aggregated into credits. Corporates buy these credits, and you earn Energy Cash rewards.' },
  { patterns: ['solar nft', 'nft', 'fractional', 'tokenized', 'token'], answer: 'Solar NFTs are tokenized fractional ownership shares in solar infrastructure. You can own a piece of a solar farm and earn passive income from the energy it generates, recorded transparently on the blockchain.' },
  { patterns: ['bulk buy', 'bulkbuy', 'wholesale', 'procurement', 'bulk'], answer: 'Bulk Buy lets solar installers pool their purchasing power to unlock wholesale pricing on panels, inverters, and batteries. The more installers that join a pool, the deeper the discounts. Sign up as a technician and join a procurement pool.' },
  { patterns: ['care', 'maintenance', 'repair', 'broken', 'fix', 'service'], answer: 'KilowattX Care connects households with verified solar technicians for maintenance and repair. Jobs are backed by escrow — payment is only released after the work is completed and approved by the customer. A 15% platform fee applies.' },
  { patterns: ['dao', 'governance', 'community', 'voting', 'vote'], answer: 'Community Energy DAOs let communities pool resources, collectively own energy infrastructure, and govern local micro-grids via decentralized voting. Every token holder has a voice in how the community energy assets are managed.' },
  { patterns: ['trading', 'peer to peer', 'p2p', 'sell energy', 'buy energy'], answer: 'P2P Energy Trading allows you to buy and sell energy directly with other users on the platform. Blockchain ensures transparent, trustless transactions without intermediaries.' },
  { patterns: ['utility', 'kenya power', 'kplc', 'electricity', 'bill', 'pay'], answer: 'Utility Integration lets you purchase electricity from providers like Kenya Power using stablecoins (USDC/USDT). The process is seamless, instant, and fully transparent on-chain.' },
  { patterns: ['dashboard', 'personal', 'home', 'account', 'profile'], answer: 'Your Personal Dashboard shows live energy usage, bill history, spending trends, carbon savings, appliance breakdown, and an audit trail of all transactions. You can edit your profile, request technicians, and get email updates on milestones.' },
  { patterns: ['wallet', 'connect', 'metamask', 'walletconnect', 'blockchain'], answer: 'KilowattX supports Web3 wallets via WalletConnect and MetaMask. Click "Connect Wallet" in the top navigation to link your wallet. This enables blockchain interactions like NFT purchases and DAO voting.' },
  { patterns: ['mpesa', 'payment', 'pay', 'm-pesa', 'money'], answer: 'Technician payments are processed via M-Pesa. When a job is completed and approved by the customer, the technician receives 85% of the quoted amount via M-Pesa (15% platform fee applies). Users can also use stablecoins for other transactions.' },
  { patterns: ['price', 'cost', 'how much', 'fee', 'charge', 'expensive'], answer: 'KilowattX is free for households to use. Technicians pay a 15% platform fee on completed jobs. Carbon Vault, Bulk Buy, and other features are free to access. Solar NFT purchases have no additional fees beyond the blockchain gas.' },
  { patterns: ['contact', 'phone', 'email', 'reach', 'support', 'help'], answer: 'You can reach KilowattX support at:\n📞 +254 796 820 013\n📧 info@kilowattx.com\n💬 WhatsApp: join our community group\n📍 Nairobi, Kenya\nOffice hours: Mon-Fri 8am-6pm EAT, Sat 9am-1pm EAT.' },
  { patterns: ['privacy', 'data', 'security', 'safe', 'personal information'], answer: 'Your data is encrypted and stored securely. Blockchain transactions are pseudonymous. We never sell your data to third parties. You have the right to access, correct, or delete your personal data. See our Privacy Policy for full details.' },
  { patterns: ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening'], answer: 'Hello! Welcome to KilowattX. I am here to help you with any questions about our decentralized energy platform. How can I assist you today?' },
  { patterns: ['thank', 'thanks', 'appreciate'], answer: 'You are welcome! If you have any more questions about KilowattX, feel free to ask. I am here to help 24/7.' },
  { patterns: ['who founded', 'founder', 'team', 'who made', 'who created', 'who is behind'], answer: 'KilowattX was founded by:\n🔧 Raphael John — Founder, Electrical Engineer & Hardware Engineer\n💻 Douglas Mwebi — Co-Founder, Blockchain Engineer & Software Engineer\n\nTogether, they built KilowattX to decentralize energy access across Africa using blockchain, IoT, and community collaboration.' },
];

function findAnswer(input: string): string {
  const lower = input.toLowerCase().trim();
  for (const item of KNOWLEDGE) {
    if (item.patterns.some((p) => lower.includes(p))) return item.answer;
  }
  return "I am not sure about that specific question. Here is what I can help with:\n\n• What is KilowattX?\n• How to create an account\n• How to become a technician\n• Carbon Vault & carbon credits\n• Solar NFTs & Bulk Buy\n• KilowattX Care (maintenance)\n• Energy DAOs & P2P trading\n• Utility & payments\n• Contact & support info\n• Our founding team\n\nTry asking about any of these topics!";
}

function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Hello! I am the KilowattX assistant. I can answer questions about our platform, features, accounts, and more. How can I help you today?' },
  ]);
  const [input, setInput] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setTimeout(() => {
      setMessages((prev) => [...prev, { role: 'bot', text: findAnswer(text) }]);
    }, 400);
  };

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-24 right-6 z-50 bg-blue-600 hover:bg-blue-700 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/30 transition-all duration-300 hover:scale-110"
        aria-label="Chat with KilowattX assistant"
      >
        {open ? <X className="h-6 w-6" /> : <Bot className="h-7 w-7" />}
      </button>

      {open && (
        <div className="fixed bottom-40 right-6 z-50 w-[360px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden" style={{ height: '500px' }}>
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-5 py-4 flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full"><Bot className="h-5 w-5" /></div>
            <div>
              <p className="font-bold text-sm">KilowattX Assistant</p>
              <p className="text-blue-100 text-xs">Ask me anything about the platform</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-md'
                    : 'bg-gray-100 text-gray-800 rounded-bl-md'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="border-t border-gray-100 p-3">
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about KilowattX..."
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button type="submit" className="bg-blue-600 text-white p-2.5 rounded-xl hover:bg-blue-700 transition">
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export function ChatBotWidget() {
  return <ChatBot />;
}
