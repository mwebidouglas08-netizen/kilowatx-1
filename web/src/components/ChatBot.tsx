'use client';
import { useState, useRef, useEffect } from 'react';
import { X, Send } from 'lucide-react';

interface Message { role: 'user' | 'bot'; text: string; }

const KNOWLEDGE: { patterns: string[]; answer: string }[] = [
  // ── Platform overview ──
  { patterns: ['what is kilowattx', 'about kilowattx', 'tell me about', 'what does kilowattx do', 'explain kilowattx', 'platform overview', 'describe kilowattx', 'overview'], answer: 'KilowattX is a decentralized energy platform that combines IoT smart metering, blockchain transparency, and community solar collaboration to make clean energy accessible, verifiable, and profitable across Africa.\n\nKey stats:\n• 91+ verified solar partners\n• 150MW+ energy capacity tracked\n• 45,000+ tons of CO₂ avoided\n• $2.1M+ value facilitated\n• Serving Kenya, Uganda, Tanzania, Rwanda' },
  { patterns: ['mission', 'vision', 'goal', 'purpose', 'why exists', 'why was'], answer: 'Our mission is to decentralize energy access across Africa. We saw that 600 million Africans lack reliable power while the $40B annual energy market remains opaque and centralized. KilowattX bridges this gap by combining IoT devices, blockchain verification, and DeFi mechanics to make clean energy a verifiable, tradeable asset for everyone.' },
  { patterns: ['how does it work', 'how it works', 'process', 'steps', 'workflow'], answer: 'KilowattX works in 4 steps:\n\n1️⃣ Install & Connect — Partner with a verified solar installer from our hub of 91+ companies.\n2️⃣ Track & Verify — IoT smart meters record every kWh on-chain, creating immutable proof.\n3️⃣ Aggregate & Mint — Your energy joins the Carbon Vault, minting tradeable carbon credits.\n4️⃣ Earn & Grow — Sell credits to corporates, earn Energy Cash, reinvest in more solar.' },

  // ── Accounts & signup ──
  { patterns: ['how to sign up', 'create account', 'register', 'get started', 'how do i join', 'sign up', 'create profile', 'new account'], answer: 'To create a household account:\n\n1. Visit the Dashboard page\n2. Click "Create Your Personal Home"\n3. Fill in your name, email, phone, address, meter number, and household size\n4. Your account is created instantly\n5. You receive a welcome email with your dashboard link\n\nIt is completely free! You can track energy, bills, carbon savings, and get email updates.' },
  { patterns: ['login', 'sign in', 'log in', 'access account', 'enter account'], answer: 'To access your account, visit the Dashboard page. If you have a household account, your profile loads automatically from your browser. For technician accounts, visit the Technician Portal and log in with your credentials. Wallet users can connect via MetaMask or WalletConnect from the top navigation.' },
  { patterns: ['delete account', 'remove account', 'close account', 'cancel account'], answer: 'To delete your account, go to your Dashboard and use the delete option. This will permanently remove your profile and data. Note: blockchain transactions are permanent and cannot be undone. Contact support at info@kilowattx.com if you need assistance.' },
  { patterns: ['edit profile', 'update profile', 'change info', 'change details', 'modify account'], answer: 'To edit your profile, go to your Dashboard and click the edit button. You can update your name, phone, address, meter number, and household size. Changes are saved instantly and you receive a confirmation email.' },

  // ── Dashboard & features ──
  { patterns: ['dashboard', 'personal', 'home', 'account', 'profile', 'my home'], answer: 'Your Personal Dashboard shows:\n\n📊 Live energy usage & meter balance\n💰 Bill history & spending trends\n🌱 Carbon savings & appliance breakdown\n📋 Audit trail of all transactions\n🔔 Notifications for milestones\n📧 Email updates on low balance, job updates & carbon milestones\n\nYou can also request technicians, buy tokens, and get help directly from your dashboard.' },
  { patterns: ['live usage', 'real time', 'real-time', 'energy data', 'meter reading', 'consumption'], answer: 'Your IoT smart meter records energy consumption in real-time. The data is verified on-chain and displayed in your dashboard as live usage graphs, spending trends, and historical comparisons. You can see hourly, daily, and monthly consumption patterns.' },
  { patterns: ['bill', 'invoice', 'spending', 'cost', 'energy cost', 'electricity bill'], answer: 'Your dashboard tracks all energy spending with detailed bill history, spending trends charts, and projections. You can see how much you spend per kWh, compare months, and set budget alerts. Payments are processed via M-Pesa or stablecoins.' },
  { patterns: ['audit', 'trail', 'transaction history', 'blockchain record', 'proof'], answer: 'Every transaction on KilowattX is recorded on the blockchain, creating an immutable audit trail. Your dashboard shows all transactions with timestamps, amounts, and blockchain verification status. This provides complete transparency and proof of all energy activity.' },
  { patterns: ['notification', 'alert', 'email update', 'update'], answer: 'KilowattX sends email notifications for:\n• Welcome email on account creation\n• Low energy balance alerts\n• Job status updates (technicians)\n• Carbon milestone celebrations\n• Profile update confirmations\n\nAll notifications are also stored in your in-app notification bell.' },
  { patterns: ['appliance', 'device', 'breakdown', 'per device'], answer: 'Your dashboard breaks down energy consumption by appliance type. You can see which devices use the most energy and optimize your usage accordingly. This helps you reduce costs and maximize your carbon savings.' },

  // ── Technician ──
  { patterns: ['technician', 'become a technician', 'work as technician', 'technician signup', 'kyc', 'verify', 'technician portal', 'technician account'], answer: 'To become a KilowattX technician:\n\n1. Click "Become a Technician" in the navigation\n2. Fill in your personal details\n3. Upload your National ID for KYC (compulsory)\n4. Submit certifications and experience\n5. Admin reviews within 24-48 hours\n6. Once approved, access jobs, submit quotes, and earn via M-Pesa\n\nKYC is mandatory — all technicians are verified before accessing the job board.' },
  { patterns: ['job board', 'available jobs', 'find jobs', 'get jobs', 'work'], answer: 'The Technician Job Board shows all available maintenance and repair jobs in your area. You can filter by job type, location, and budget. Once approved as a technician, you can view job details, submit quotes, and accept assignments. Jobs are escrow-backed for payment security.' },
  { patterns: ['quote', 'submit quote', 'bid', 'pricing', 'quote price'], answer: 'As a verified technician, you can submit quotes for available jobs. Include your proposed price, estimated timeline, and description of work. The customer reviews quotes and selects the best one. Once accepted, the job moves to active status and payment is held in escrow.' },
  { patterns: ['escrow', 'payment hold', 'secure payment', 'payment security'], answer: 'All KilowattX Care jobs are backed by escrow. When a customer accepts a quote, the payment is held in escrow. The technician completes the work, the customer approves it, and then payment is released. Technicians receive 85% of the quoted amount (15% platform fee). Payment is via M-Pesa.' },
  { patterns: ['platform fee', 'commission', 'cut', 'percentage', '15%'], answer: 'KilowattX charges a 15% platform fee on all completed technician jobs. This covers escrow processing, platform maintenance, insurance, and support. Technicians receive 85% of the quoted amount. All other features (dashboard, Carbon Vault, Bulk Buy) are free to use.' },
  { patterns: ['earn', 'income', 'make money', 'revenue', 'salary', 'earning'], answer: 'Technicians earn by completing maintenance and repair jobs through KilowattX Care. After a job is approved, you receive 85% of the quoted amount via M-Pesa. You can also earn through:\n• Bulk Buy procurement margins\n• Carbon Vault contributions\n• Solar NFT passive income\n\nTop technicians earn KES 50,000-200,000+ per month.' },

  // ── Carbon Vault ──
  { patterns: ['carbon vault', 'carbon credit', 'carbon', 'co2', 'emissions', 'carbon trading', 'carbon sale'], answer: 'The Carbon Vault aggregates clean energy contributions from all users into verified, tradeable carbon credits.\n\nHow it works:\n1. Your smart meter tracks every kWh of clean energy\n2. Data is verified on-chain\n3. Contributions are aggregated into carbon credits\n4. Corporates buy these credits\n5. You earn Energy Cash rewards\n\nEvery kWh you generate contributes to carbon credit generation.' },

  // ── Solar NFTs ──
  { patterns: ['solar nft', 'nft', 'fractional', 'tokenized', 'token', 'solar farm ownership', 'own solar'], answer: 'Solar NFTs are tokenized fractional ownership shares in solar infrastructure.\n\n• Own a piece of a solar farm\n• Earn passive income from energy generated\n• Track ownership on blockchain\n• Trade NFTs on supported exchanges\n• No maintenance required — infrastructure is managed by partners\n\nNFT prices vary based on solar farm size and location. Returns are proportional to energy production.' },

  // ── Bulk Buy ──
  { patterns: ['bulk buy', 'bulkbuy', 'wholesale', 'procurement', 'bulk', 'pool', 'discount', 'cheaper'], answer: 'Bulk Buy lets solar installers pool their purchasing power to unlock wholesale pricing.\n\nBenefits:\n• Panels, inverters, batteries at wholesale rates\n• More installers = deeper discounts\n• Transparent pricing on-chain\n• Group orders tracked and verified\n• Savings of 15-30% vs retail\n\nSign up as a technician and join a procurement pool to start saving.' },

  // ── Care ──
  { patterns: ['care', 'maintenance', 'repair', 'broken', 'fix', 'service', 'technician service'], answer: 'KilowattX Care connects households with verified solar technicians for maintenance and repair.\n\nFeatures:\n• Escrow-backed payments\n• Verified, KYC-checked technicians\n• Transparent pricing\n• Before/after photo verification\n• Guaranteed workmanship\n• M-Pesa payment processing\n\nRequest a technician from your dashboard or the Care page.' },
  { patterns: ['before photo', 'after photo', 'photo', 'upload'], answer: 'Technicians upload before photos when starting a job and after photos when completing it. This provides visual proof of work completed and helps customers verify the quality before approving payment release.' },

  // ── DAO ──
  { patterns: ['dao', 'governance', 'community', 'voting', 'vote', 'decentralized'], answer: 'Community Energy DAOs let communities:\n\n• Pool resources to collectively own infrastructure\n• Govern local micro-grids via decentralized voting\n• Decide on maintenance, upgrades, and expansion\n• Distribute profits to token holders\n• Make transparent, community-driven decisions\n\nEvery token holder has a proportional voice in governance.' },
  { patterns: ['token', 'governance token', 'voting power', 'stake'], answer: 'Governance tokens represent your stake in KilowattX DAOs. The more tokens you hold, the more voting power you have. Tokens are earned through platform participation, energy generation, and carbon credit contributions. You can also purchase tokens on supported exchanges.' },

  // ── P2P Trading ──
  { patterns: ['trading', 'peer to peer', 'p2p', 'sell energy', 'buy energy', 'energy marketplace', 'trade'], answer: 'P2P Energy Trading lets you buy and sell energy directly with other users.\n\n• Sell excess solar energy to neighbors\n• Buy energy when your panels underperform\n• Blockchain ensures transparent, trustless transactions\n• No intermediaries — direct user-to-user\n• Stablecoin or Energy Cash payments\n\nThis creates a local energy marketplace that benefits everyone.' },

  // ── Utility ──
  { patterns: ['utility', 'kenya power', 'kplc', 'electricity', 'pay bill', 'buy tokens', 'prepaid'], answer: 'Utility Integration lets you purchase electricity from providers like Kenya Power using stablecoins (USDC/USDT).\n\n• Buy prepaid electricity tokens\n• Pay utility bills directly\n• Seamless, instant transactions\n• Fully transparent on-chain\n• No more queuing at pay points\n\nConnect your utility account in the Dashboard to start using this feature.' },

  // ── Wallet & blockchain ──
  { patterns: ['wallet', 'connect', 'metamask', 'walletconnect', 'blockchain', 'web3', 'crypto'], answer: 'KilowattX supports Web3 wallets:\n\n• MetaMask — browser extension or mobile app\n• WalletConnect — scan QR code from any wallet\n• Coinbase Wallet — for US-based users\n\nClick "Connect Wallet" in the top navigation to link your wallet. This enables:\n• NFT purchases\n• DAO voting\n• Stablecoin transactions\n• Blockchain verification\n\nWe operate on Base Sepolia testnet (chain 84532).' },
  { patterns: ['blockchain', 'chain', 'network', 'base sepolia', 'ethereum', 'smart contract'], answer: 'KilowattX runs on Base Sepolia (chain ID 84532), a Layer 2 Ethereum network.\n\nSmart contracts:\n• Energy Token — ERC-20 token for platform transactions\n• Meter Manager — manages IoT meter registrations\n\nAll energy data, carbon credits, and NFT ownership are verified on-chain for permanent transparency.' },
  { patterns: ['stablecoin', 'usdc', 'usdt', 'dollar'], answer: 'KilowattX uses stablecoins (USDC/USDT) for platform transactions:\n• Utility bill payments\n• P2P energy trading\n• Carbon credit purchases\n• NFT transactions\n\nStablecoins provide price stability and instant settlement without the volatility of other cryptocurrencies.' },

  // ── Payments ──
  { patterns: ['mpesa', 'm-pesa', 'm-pesa payment', 'mobile money', 'money'], answer: 'M-Pesa is the primary payment method for technician services:\n\n• Customers pay via M-Pesa\n• Payment is held in escrow\n• Technicians receive 85% via M-Pesa after job approval\n• Instant processing\n• No bank account required\n\nM-Pesa works across Kenya, Uganda, Tanzania, and Rwanda.' },
  { patterns: ['pay', 'payment', 'how to pay', 'payment method', 'pay for'], answer: 'KilowattX supports multiple payment methods:\n\n1. M-Pesa — for technician services (primary)\n2. USDC/USDT stablecoins — for platform transactions\n3. Bank transfers — for Bulk Buy orders\n\nAll payments are tracked on-chain for transparency. Escrow protects both customers and technicians.' },

  // ── Pricing ──
  { patterns: ['price', 'cost', 'how much', 'fee', 'charge', 'expensive', 'cheap', 'free', 'subscription'], answer: 'KilowattX pricing:\n\n✅ FREE for households — dashboard, energy tracking, carbon savings\n✅ FREE to create an account\n✅ FREE to browse jobs (technicians)\n\n💰 15% platform fee — on completed technician jobs only\n💰 NFT purchases — market price + blockchain gas\n💰 Bulk Buy — wholesale prices (no platform fee)\n\nNo subscriptions, no hidden fees. You only pay when you earn.' },

  // ── Contact & support ──
  { patterns: ['contact', 'phone', 'email', 'reach', 'support', 'help', 'customer service'], answer: 'Contact KilowattX:\n\n📞 Phone: +254 796 820 013\n📧 Email: info@kilowattx.com\n💬 WhatsApp: Join our community group\n📍 Location: Nairobi, Kenya\n\nOffice hours:\n• Mon-Fri: 8:00 AM - 6:00 PM EAT\n• Saturday: 9:00 AM - 1:00 PM EAT\n• Sunday: Closed\n\nWe reply to emails within 24 hours.' },
  { patterns: ['whatsapp', 'community', 'group', 'chat group'], answer: 'Join the KilowattX WhatsApp Community:\n\nhttps://chat.whatsapp.com/JVrrEvCHCSG1cWlg7VX7Fd\n\nBenefits:\n• Instant answers from 500+ members\n• Get help from other users and technicians\n• Stay updated on platform news\n• Connect with solar partners\n• Network with the community' },
  { patterns: ['office', 'location', 'address', 'where', 'based', 'headquarters'], answer: 'KilowattX is headquartered in Nairobi, Kenya.\n\nWe serve solar partners across East Africa including Kenya, Uganda, Tanzania, and Rwanda.\n\nOffice hours: Mon-Fri 8am-6pm EAT, Sat 9am-1pm EAT.' },
  { patterns: ['hours', 'open', 'when', 'business hours', 'working hours'], answer: 'KilowattX office hours:\n\n• Monday - Friday: 8:00 AM - 6:00 PM EAT\n• Saturday: 9:00 AM - 1:00 PM EAT\n• Sunday: Closed\n\nOur platform operates 24/7. You can access your dashboard, make payments, and use all features anytime.' },

  // ── Privacy & security ──
  { patterns: ['privacy', 'data', 'security', 'safe', 'personal information', 'protect', 'encrypt'], answer: 'KilowattX takes privacy seriously:\n\n🔒 Data encryption — all personal data is encrypted at rest and in transit\n🔗 Blockchain — transactions are pseudonymous, not linked to identity\n🚫 No data selling — we never sell your data to third parties\n✅ Your rights — access, correct, or delete your data anytime\n📋 GDPR compliant — full privacy policy available\n\nContact info@kilowattx.com for data requests.' },
  { patterns: ['gdpr', 'compliance', 'regulation', 'law', 'legal'], answer: 'KilowattX complies with data protection regulations including GDPR and Kenya\'s Data Protection Act 2019.\n\nYour rights:\n• Access your personal data\n• Correct inaccurate data\n• Delete your account and data\n• Export your data\n• Opt out of non-essential data collection\n\nEmail info@kilowattx.com to exercise your rights.' },

  // ── Founders & team ──
  { patterns: ['who founded', 'founder', 'team', 'who made', 'who created', 'who is behind', 'leadership'], answer: 'KilowattX was founded by:\n\n💻 Douglas Mwebi — Founder\nBlockchain Engineer & Software Engineer\nArchitect of the platform\'s blockchain infrastructure, smart contracts, and full-stack development.\n\n🔧 Raphael John — Co-Founder\nElectrical Engineer & Hardware Engineer\nDesigned the IoT smart metering hardware and energy monitoring systems.\n\nTogether, they built Kilowattx to decentralize energy access across Africa using blockchain, IoT, and community collaboration.' },
  { patterns: ['douglas mwebi', 'douglas', 'mwebi'], answer: 'Douglas Mwebi is the Founder of KilowattX.\n\nHe is a Blockchain Engineer & Software Engineer who architected the platform\'s blockchain infrastructure, smart contracts, and full-stack development. He leads the technical vision and development of the KilowattX ecosystem.' },
  { patterns: ['raphael john', 'raphael', 'john'], answer: 'Raphael John is the Co-Founder of KilowattX.\n\nHe is an Electrical Engineer & Hardware Engineer who designed the IoT smart metering hardware and energy monitoring systems. He leads the hardware innovation and IoT infrastructure that powers KilowattX\'s real-time energy tracking.' },

  // ── Solar partners ──
  { patterns: ['solar partner', 'partner', 'installer', 'companies', 'brands', 'trusted by'], answer: 'KilowattX partners with 91+ verified solar companies across East Africa, including:\n\n• M-KOPA\n• d.light\n• SunCulture\n• Davis & Shirtliff\n• PowerGen\n• Sun King\n• Plexus Energy\n\nThese partners are verified for quality, reliability, and compliance with our standards.' },
  { patterns: ['verify', 'verification', 'trusted', 'quality', 'standards'], answer: 'All KilowattX partners and technicians go through rigorous verification:\n\n• Business registration and license verification\n• Technical certification review\n• Customer reference checks\n• On-site inspections where applicable\n• Ongoing performance monitoring\n\nThis ensures every interaction on the platform meets our quality standards.' },

  // ── Impact & stats ──
  { patterns: ['impact', 'statistics', 'numbers', 'stats', 'results', 'achievements'], answer: 'KilowattX impact:\n\n🌍 600M+ Africans without reliable power (our market)\n☀️ 91+ verified solar partners\n⚡ 150MW+ energy capacity tracked\n🌱 45,000+ tons of CO₂ avoided\n💰 $2.1M+ value facilitated\n🏘️ Serving Kenya, Uganda, Tanzania, Rwanda\n\nWe are on a mission to democratize energy access across the continent.' },
  { patterns: ['africa', 'kenya', 'uganda', 'tanzania', 'rwanda', 'east africa', 'continent'], answer: 'KilowattX operates across East Africa:\n\n🇰🇪 Kenya — Headquarters in Nairobi, largest market\n🇺🇬 Uganda — Growing partner network\n🇹🇿 Tanzania — Expanding operations\n🇷🇼 Rwanda — Community energy projects\n\nWe plan to expand across the entire African continent, targeting markets with high solar potential and limited grid access.' },

  // ── Technical details ──
  { patterns: ['iot', 'smart meter', 'meter', 'sensor', 'device', 'hardware'], answer: 'KilowattX uses IoT smart meters for real-time energy monitoring:\n\n• Tamper-proof design\n• Records every kWh on-chain\n• Real-time data transmission\n• Automated carbon credit generation\n• Remote monitoring and diagnostics\n• Hardware designed by Co-Founder Raphael John\n\nMeters are installed by verified solar partners during setup.' },
  { patterns: ['smart contract', 'contract', 'solidity', 'code', 'protocol'], answer: 'KilowattX smart contracts on Base Sepolia:\n\n• Energy Token (ERC-20) — platform currency for transactions\n• Meter Manager — manages IoT meter registrations and data\n\nAll contracts are audited and open-source. They handle:\n• Energy data verification\n• Carbon credit minting\n• NFT ownership\n• DAO governance\n• Escrow payments' },
  { patterns: ['api', 'integration', 'developer', 'build', 'sdk'], answer: 'KilowattX provides APIs for:\n\n• Energy data queries\n• Carbon credit tracking\n• Partner integrations\n• Webhook notifications\n\nDeveloper documentation is available at our GitHub repository. For partnership or integration inquiries, contact info@kilowattx.com.' },

  // ── Company info ──
  { patterns: ['when founded', 'founded', 'started', 'history', 'year', 'established'], answer: 'KilowattX was founded in 2024 with the mission to decentralize energy access across Africa. The platform was built to address the $40B annual energy market opportunity and the 600 million Africans without reliable power.' },
  { patterns: ['funding', 'investment', 'invest', 'series', 'raise', 'backed by'], answer: 'KilowattX is a growing startup focused on sustainable revenue through platform fees and carbon credit trading. We are actively seeking partnerships and investment to expand across Africa. For investment inquiries, contact info@kilowattx.com.' },
  { patterns: ['competition', 'competitor', 'alternative', 'vs', 'compared to', 'better than'], answer: 'KilowattX differentiates through:\n\n🔗 Blockchain transparency — every transaction verified on-chain\n🤖 IoT smart metering — tamper-proof real-time data\n💰 Carbon Vault — turn energy into tradeable credits\n🤝 Community DAOs — decentralized governance\n🌍 Built for Africa — M-Pesa, local markets, affordable\n\nNo other platform combines all these features in one ecosystem.' },

  // ── General ──
  { patterns: ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'good evening', 'sup', 'yo'], answer: 'Hello! Welcome to KilowattX. I am here to help you with any questions about our decentralized energy platform.\n\nI can help with:\n• Platform features & how they work\n• Account creation & management\n• Technician registration & KYC\n• Carbon Vault & carbon credits\n• Solar NFTs & Bulk Buy\n• Payments & pricing\n• Contact information\n• Founding team\n\nWhat would you like to know?' },
  { patterns: ['thank', 'thanks', 'appreciate', 'grateful'], answer: 'You are welcome! If you have any more questions about KilowattX, feel free to ask anytime. I am here to help 24/7. Have a great day!' },
  { patterns: ['bye', 'goodbye', 'see you', 'later', 'exit'], answer: 'Goodbye! Thank you for using KilowattX. Remember, you can always come back and ask me anything. Have a wonderful day!' },
  { patterns: ['joke', 'funny', 'humor', 'laugh'], answer: 'Here is one: Why did the solar panel break up with the wind turbine? Because it found someone more attractive!\n\nBut seriously, clean energy is no joke — and neither is KilowattX\'s mission to bring it to every African home.' },
  { patterns: ['help', 'what can you do', 'capabilities', 'features', 'options'], answer: 'I can help you with:\n\n📋 Platform — what KilowattX is, how it works\n👤 Accounts — signup, login, profile management\n🔧 Technicians — registration, KYC, job board\n🌱 Carbon Vault — credits, trading, rewards\n🖼️ Solar NFTs — ownership, income, trading\n📦 Bulk Buy — wholesale pricing, pools\n🛠️ Care — maintenance, repair, escrow\n🏛️ DAOs — governance, voting, community\n💱 Trading — P2P energy marketplace\n🔌 Utility — Kenya Power, bill payments\n💳 Payments — M-Pesa, stablecoins\n💰 Pricing — fees, costs, free features\n📞 Contact — phone, email, WhatsApp\n👥 Team — founders and their roles\n🔒 Security — privacy, data protection\n\nAsk me anything!' },

  // ── Open-ended / conversational ──
  { patterns: ['solar energy', 'solar power', 'renewable energy', 'clean energy', 'green energy', 'photovoltaic', 'sunlight'], answer: 'Solar energy is the future of African power! Here is why it matters:\n\n• Africa receives 40% of global solar irradiance — the most sun on Earth\n• Solar costs have dropped 89% since 2010\n• Off-grid solar is the fastest way to electrify rural Africa\n• Every kWh of solar avoids ~0.5kg of CO₂\n• Home solar systems cost $200-2000 depending on size\n\nKilowattX makes solar verifiable and tradeable through blockchain. Want to know how?' },
  { patterns: ['climate change', 'global warming', 'environment', 'sustainability', 'carbon footprint', 'emissions'], answer: 'Climate change is the biggest challenge of our time, and Africa is both highly vulnerable and full of solutions:\n\n• Africa contributes <4% of global emissions but suffers most\n• Solar potential is the highest of any continent\n• Off-grid solar can leapfrog dirty grid power entirely\n• Carbon credits help fund clean energy projects\n\nKilowattX directly fights climate change by making every kWh of clean energy verifiable and tradeable. Our users have avoided 45,000+ tons of CO₂!' },
  { patterns: ['energy access', 'electrification', 'power outage', 'blackout', 'load shedding', 'no power'], answer: 'Energy poverty affects 600 million Africans. The consequences are devastating:\n\n• No power means no hospitals, no vaccines\n• Children study by candlelight\n• Businesses lose $2.4B annually from outages\n• Food spoils without cold storage\n\nKilowattX addresses this by:\n1. Connecting households with verified solar installers\n2. Tracking energy on blockchain for transparency\n3. Enabling community-owned micro-grids\n4. Making solar profitable through carbon credits\n\nWant to get started?' },
  { patterns: ['ai', 'artificial intelligence', 'machine learning', 'chatbot', 'technology', 'innovation'], answer: 'Technology is transforming energy in Africa:\n\n• AI-powered smart meters optimize energy usage\n• IoT sensors monitor solar performance in real-time\n• Blockchain ensures transparent, tamper-proof data\n• Mobile money (M-Pesa) enables instant payments\n\nKilowattX combines IoT, AI, and blockchain to create the most advanced energy platform in Africa. Our smart meters automatically track, verify, and report every kWh generated.' },
  { patterns: ['future', 'vision 2030', 'where are you going', 'roadmap', 'plan', 'expansion', 'next'], answer: 'KilowattX roadmap:\n\n• 2024 — Platform launch, 91+ solar partners\n• 2025 — Carbon Vault production, 20+ countries\n• 2026 — P2P energy trading, utility integration\n• 2027 — Community DAOs, NFT marketplace\n• 2030 — Power 10 million African homes\n\nWe are building the energy infrastructure for Africa\'s future. Every feature we ship brings us closer to universal energy access.' },
  { patterns: ['how much does solar cost', 'solar price', 'solar panel cost', 'affordability', 'cheap solar', 'affordable'], answer: 'Solar prices in Kenya (2024):\n\n• Basic home system (3 lights + phone): KES 15,000-25,000\n• Standard system (5 lights + TV + fan): KES 40,000-80,000\n• Premium system (full home): KES 100,000-300,000\n• Commercial system: KES 500,000+\n\nWith Bulk Buy on KilowattX, installers get 15-30% wholesale discounts, which means lower prices for you. PAYGo options from M-KOPA and d.light let you pay monthly.' },
  { patterns: ['solar battery', 'battery storage', 'how long', 'backup', 'energy storage'], answer: 'Solar battery storage depends on your system size:\n\n• Small (50Wh): Powers lights for 4-6 hours\n• Medium (200Wh): Runs TV + lights for 8-12 hours\n• Large (1kWh+): Full home backup for 12-24 hours\n• Tesla Powerwall (13.5kWh): 2-3 days of average use\n\nLithium-ion batteries last 10-15 years. Lead-acid batteries are cheaper but last 3-5 years. KilowattX Care helps maintain your battery system.' },
  { patterns: ['how many panels', 'panel size', 'system size', 'watts', 'kw', 'kilowatt'], answer: 'System sizing depends on your needs:\n\n• Lighting only: 100-200W (1-2 panels)\n• Lighting + TV + phone: 300-500W (2-3 panels)\n• Full home: 1-5kW (4-20 panels)\n• Business: 10-100kW (40-400 panels)\n\nEach standard panel produces 300-400W. In Kenya, you get 4-6 peak sun hours daily, so a 1kW system produces 4-6kWh per day — enough for a typical household.' },
  { patterns: ['net metering', 'feed in tariff', 'sell back', 'grid tie', 'export energy'], answer: 'Net metering lets you sell excess solar energy back to the grid:\n\n• You generate more than you use during the day\n• Excess flows back to Kenya Power grid\n• You get credit on your electricity bill\n• Credits offset nighttime grid consumption\n\nKilowattX tracks your energy flow on blockchain, providing verifiable proof of generation and export. This is coming soon with our utility integration feature.' },
  { patterns: ['solar water heater', 'water heating', 'hot water', 'geyser'], answer: 'Solar water heaters are one of the best investments in Kenya:\n\n• Save 60-80% on water heating costs\n• Payback period: 1-2 years\n• Works even on cloudy days\n• Low maintenance (15-20 year lifespan)\n• Cost: KES 30,000-80,000 installed\n\nSolar water heaters use evacuated tubes or flat-plate collectors. They are different from PV panels — they heat water directly using sunlight.' },
  { patterns: ['cooking', 'solar cooker', 'clean cooking', 'lpg', 'cooking fuel', 'gas'], answer: 'Clean cooking solutions include:\n\n• Solar cookers — free energy, slow cooking\n• Improved cookstoves — 50-60% fuel savings\n• Electric pressure cookers — solar-powered\n• Biogas — organic waste to cooking fuel\n• LPG — cleanest fossil fuel option\n\nKilowattX Care technicians can install solar-compatible electric cooking systems. Clean cooking reduces indoor air pollution, which kills 4 million people annually.' },
  { patterns: ['farm', 'agriculture', 'irrigation', 'farming', 'solar pump', 'water pump'], answer: 'Solar agriculture is transforming African farming:\n\n• Solar pumps — irrigate without diesel\n• Solar drying — preserve crops, reduce waste\n• Solar cold storage — keep produce fresh\n• Solar fencing — protect crops from wildlife\n• IoT sensors — monitor soil moisture\n\nSunCulture (a KilowattX partner) provides IoT-enabled solar irrigation for smallholder farmers. Their systems increase crop yields by 2-3x.' },
  { patterns: ['school', 'hospital', 'clinic', 'church', 'mosque', 'community', 'institution'], answer: 'Solar for institutions is a game-changer:\n\n• Schools — lighting, computers, digital learning\n• Hospitals — vaccine refrigeration, medical equipment\n• Churches/Mosques — lighting, sound systems\n• Community centers — meeting spaces, events\n\nKilowattX partners with verified installers who specialize in institutional systems. Bulk Buy provides wholesale pricing for large orders. Carbon credits can fund part of the installation.' },
  { patterns: ['electric car', 'ev', 'electric vehicle', 'ev charging', 'tesla', 'mobility'], answer: 'Electric mobility is coming to Africa:\n\n• EV adoption is growing in Kenya, Rwanda, South Africa\n• Solar-powered EV charging is the future\n• Solar charging costs KES 5/km vs KES 20/km for petrol\n• Zero emissions, zero noise pollution\n\nKilowattX will integrate EV charging stations powered by verified solar energy. Imagine charging your car with sunshine — tracked and verified on blockchain!' },
  { patterns: ['weather', 'rain', 'cloudy', 'sunshine', 'sun', 'season'], answer: 'Solar works in all weather conditions:\n\n• Direct sunlight: 100% output\n• Light clouds: 70-80% output\n• Heavy clouds: 30-50% output\n• Rain: 10-20% output\n\nKenya averages 4-6 peak sun hours daily year-round. Even during rainy seasons, solar panels produce meaningful energy. Battery storage ensures power when the sun is not shining.' },
  { patterns: ['job', 'career', 'work', 'employment', 'hiring', 'opportunity'], answer: 'KilowattX creates jobs across the energy value chain:\n\n• Solar technicians — installation & maintenance\n• Energy consultants — system design\n• Sales representatives — customer acquisition\n• Hardware engineers — IoT meter development\n• Software engineers — platform development\n• Mobile money agents — payment processing\n\nBecome a verified technician on KilowattX to access jobs. Top technicians earn KES 50,000-200,000+ per month.' },
  { patterns: ['women', 'gender', 'girl', 'female', 'empowerment', 'inclusion'], answer: 'Energy access is a gender issue:\n\n• Women spend 2-4 hours daily collecting firewood\n• Girls study better with electric lighting\n• Women-led businesses thrive with reliable power\n• Solar irrigation empowers women farmers\n\nKilowattX partners with women-led solar companies and ensures our platform is accessible to all. Clean energy is a catalyst for gender equality.' },
  { patterns: ['story', 'background', 'origin', 'how started', 'journey', 'genesis'], answer: 'KilowattX was born from a simple observation: Africa has the best solar resources on Earth, yet 600 million people lack power.\n\nDouglas Mwebi (Founder) saw blockchain could make energy verifiable. Raphael John (Co-Founder) designed IoT meters for African conditions.\n\nThey combined IoT, blockchain, and DeFi to create a platform where every kWh is tracked, verified, and tradeable. From a Nairobi startup to 91+ partners across East Africa — and we are just getting started.' },
  { patterns: ['food', 'cooking energy', 'biogas', 'waste', 'recycling', 'circular economy'], answer: 'Clean energy and food systems are deeply connected:\n\n• Biogas converts food waste to cooking fuel\n• Solar-powered cold chains reduce food waste by 40%\n• Solar irrigation increases food production 2-3x\n• Electric cooking eliminates indoor air pollution\n\nKilowattX supports the circular economy by verifying energy generation from all renewable sources, including biogas from organic waste.' },
  { patterns: ['education', 'learning', 'study', 'school fees', 'student', 'university'], answer: 'Solar transforms education in Africa:\n\n• Children study 2-3 hours longer with electric light\n• Schools can run computers and projectors\n• Digital learning platforms become accessible\n• Students can charge devices at home\n\nStudies show solar electrification improves exam scores by 20-30%. KilowattX connects schools with verified solar installers and helps fund installations through carbon credits.' },
  { patterns: ['health', 'medical', 'vaccine', 'hospital', 'clinic', 'cold chain'], answer: 'Solar saves lives in healthcare:\n\n• Vaccine refrigeration requires reliable power\n• Medical equipment needs stable electricity\n• Rural clinics often have no grid access\n• Solar cold chains prevent vaccine waste\n\nThe WHO estimates 1.5 million deaths annually from lack of electricity in health facilities. KilowattX partners with installers who specialize in healthcare solar systems.' },

  // ── Fallback ──
  { patterns: ['yes', 'no', 'ok', 'okay', 'sure', 'alright', 'fine'], answer: 'Is there anything specific about KilowattX you would like to know? I can help with platform features, accounts, payments, our founding team, and much more!' },
];

function findAnswer(input: string): string {
  const lower = input.toLowerCase().trim();
  // First pass: exact pattern match
  for (const item of KNOWLEDGE) {
    if (item.patterns.some((p) => lower.includes(p))) return item.answer;
  }
  // Second pass: partial word match
  const words = lower.split(/\s+/);
  for (const item of KNOWLEDGE) {
    if (item.patterns.some((p) => words.some((w) => w.includes(p) || p.includes(w)))) return item.answer;
  }
  // Third pass: keyword extraction for open-ended questions
  const keywords = ['energy', 'solar', 'power', 'electricity', 'africa', 'kenya', 'mpesa', 'blockchain', 'carbon', 'technician', 'install', 'panel', 'battery', 'cost', 'price', 'money', 'pay', 'free', 'nft', 'dao', 'trade', 'buy', 'sell', 'community', 'village', 'home', 'house', 'business', 'school', 'hospital', 'farm'];
  const matchedKeywords = keywords.filter(k => lower.includes(k));
  if (matchedKeywords.length > 0) {
    // Try to find a related answer based on matched keywords
    const keywordMap: Record<string, string> = {
      'energy': 'I see you are asking about energy. KilowattX is Africa\'s decentralized energy platform. We combine IoT smart metering, blockchain transparency, and community solar to make clean energy accessible. What specifically would you like to know?',
      'solar': 'Solar power is central to KilowattX! We connect you with 91+ verified solar installers across East Africa. Our platform tracks every kWh on blockchain. Want to know about solar costs, installation, or our co-investing features?',
      'power': 'Reliable power is what we are all about. 600 million Africans lack electricity. KilowattX bridges this gap with solar, blockchain verification, and community ownership. How can I help you today?',
      'africa': 'KilowattX operates across East Africa — Kenya, Uganda, Tanzania, and Rwanda. We are on a mission to bring clean energy to the entire continent. Are you interested in a specific country or feature?',
      'kenya': 'Kenya is our home market! We have the most solar partners here. Nairobi is our headquarters. From M-Pesa payments to Kenya Power integration, we are deeply embedded in the Kenyan energy ecosystem.',
      'mpesa': 'M-Pesa is our primary payment method for technician services. It is fast, secure, and available across East Africa. Customers pay via M-Pesa, payment is held in escrow, and technicians receive 85% after job approval.',
      'blockchain': 'Blockchain is the backbone of KilowattX. Every energy transaction, carbon credit, and NFT ownership is recorded on Base Sepolia (Ethereum L2). This creates transparent, tamper-proof records that anyone can verify.',
      'carbon': 'The Carbon Vault aggregates clean energy from all users into tradeable carbon credits. Your smart meter tracks every kWh, data is verified on-chain, and corporates buy these credits. You earn rewards!',
      'technician': 'Becoming a technician is easy: visit our Technician Portal, fill in details, upload your National ID (KYC is compulsory), and submit. Admin reviews within 24-48 hours. Once approved, you get access to jobs, escrow payments, and earn via M-Pesa.',
      'cost': 'KilowattX is FREE for households. Technicians pay 15% platform fee only on completed jobs. Solar NFTs and Bulk Buy have their own pricing. No subscriptions, no hidden fees. You only pay when you earn.',
      'free': 'Yes, KilowattX is FREE for households! You get a personal dashboard, energy tracking, carbon savings, and email notifications at no cost. Technicians only pay 15% on completed jobs.',
      'community': 'Community is at the heart of KilowattX. Through DAOs, communities can pool resources, collectively own infrastructure, govern micro-grids via voting, and distribute profits to token holders.',
      'home': 'Your home dashboard shows live energy usage, bill history, carbon savings, and more. You can request technicians, buy tokens, and get email updates — all from your personal dashboard.',
      'business': 'KilowattX serves businesses through commercial solar installation, Bulk Buy wholesale pricing, and Carbon Vault credits. Our partners like OFGEN and Plexus Energy specialize in commercial/industrial systems.',
    };
    for (const keyword of matchedKeywords) {
      if (keywordMap[keyword]) return keywordMap[keyword];
    }
  }
  // Ultimate fallback
  return "I appreciate your question! While I specialize in KilowattX topics, I may not have a specific answer for that. Here are some things I can definitely help with:\n\n• Platform features & how it works\n• Account creation & management\n• Technician registration & KYC\n• Carbon Vault & carbon credits\n• Solar NFTs & Bulk Buy\n• Payments (M-Pesa, stablecoins)\n• Pricing & fees\n• Contact information\n• Our founding team\n• Privacy & security\n\nTry asking about any of these topics, or say 'help' for a full list!";
}

// Custom KilowattX lightning bolt SVG icon
const BoltIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M13 2L3 14H12L11 22L21 10H12L13 2Z" fill="currentColor" />
  </svg>
);

function ChatBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'bot', text: 'Hello! I am the KilowattX assistant. I can answer anything about our platform — features, accounts, payments, our team, and more. How can I help you today?' },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isTyping]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [...prev, { role: 'bot', text: findAnswer(text) }]);
    }, 600 + Math.random() * 400);
  };

  const quickActions = [
    'What is KilowattX?',
    'How to sign up?',
    'Become a technician',
    'Carbon Vault',
    'Contact info',
    'Founding team',
  ];

  return (
    <>
      {/* Floating button with custom KilowattX icon */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-24 right-6 z-50 bg-gradient-to-br from-blue-600 to-emerald-500 hover:from-blue-700 hover:to-emerald-600 text-white w-14 h-14 rounded-full flex items-center justify-center shadow-lg shadow-blue-500/30 transition-all duration-300 hover:scale-110"
        aria-label="Chat with KilowattX assistant"
      >
        {open ? <X className="h-6 w-6" /> : <BoltIcon className="h-7 w-7" />}
      </button>

      {open && (
        <div className="fixed bottom-40 right-6 z-50 w-[380px] max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden" style={{ height: '540px' }}>
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-emerald-600 text-white px-5 py-4 flex items-center gap-3">
            <div className="bg-white/20 p-2 rounded-full backdrop-blur-sm">
              <BoltIcon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-sm">KilowattX Assistant</p>
              <p className="text-blue-100 text-xs">Ask me anything about the platform</p>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></span>
              <span className="text-xs text-emerald-200">Online</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {m.role === 'bot' && (
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center mr-2 mt-0.5 shrink-0">
                    <BoltIcon className="h-3.5 w-3.5 text-white" />
                  </div>
                )}
                <div className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-line ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-md'
                    : 'bg-white text-gray-800 rounded-bl-md shadow-sm border border-gray-100'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-600 to-emerald-500 flex items-center justify-center mr-2 mt-0.5 shrink-0">
                  <BoltIcon className="h-3.5 w-3.5 text-white" />
                </div>
                <div className="bg-white text-gray-800 rounded-2xl rounded-bl-md px-4 py-3 shadow-sm border border-gray-100">
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick actions */}
          {messages.length <= 2 && (
            <div className="px-4 pb-2 flex flex-wrap gap-1.5">
              {quickActions.map((q) => (
                <button key={q} onClick={() => { setInput(q); setTimeout(send, 50); }} className="bg-blue-50 text-blue-700 text-xs px-3 py-1.5 rounded-full hover:bg-blue-100 transition font-medium">{q}</button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="border-t border-gray-100 p-3 bg-white">
            <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about KilowattX..."
                className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button type="submit" className="bg-gradient-to-r from-blue-600 to-emerald-500 text-white p-2.5 rounded-xl hover:from-blue-700 hover:to-emerald-600 transition">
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
