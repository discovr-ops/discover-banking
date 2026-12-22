import { FormEvent, ReactNode, useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRightLeft,
  ArrowUpFromLine,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  FileText,
  Headphones,
  Home,
  Landmark,
  LogOut,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Search,
  Send,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Section = 'overview' | 'transactions' | 'transfer' | 'support' | 'settings';
type TransactionType = 'all' | 'deposit' | 'payment' | 'withdrawal' | 'transfer';
type Country = 'United States' | 'United Kingdom' | 'Germany' | 'France';

type Transaction = {
  id: string;
  transaction_date: string;
  description: string;
  transaction_type: Exclude<TransactionType, 'all'>;
  amount: number;
  status: 'completed' | 'pending' | 'declined';
  running_balance: number;
};

type SupportMessage = {
  id: string;
  sender: 'customer' | 'support';
  body: string;
  created_at: string;
};

type Beneficiary = {
  accountHolder: string;
  bankName: string;
  maskedAccount: string;
  country: string;
  routing: string;
  status: string;
};

type SandboxBankMatch = {
  country: Country;
  accountNumber: string;
  routing: string;
  bankName: string;
};

const sandboxBankMatches: SandboxBankMatch[] = [
  { country: 'United States', accountNumber: '123456789', routing: '110000000', bankName: 'Harbor National Bank · sandbox' },
  { country: 'United States', accountNumber: '987654321', routing: '220000000', bankName: 'Cedar Trust Bank · sandbox' },
  { country: 'United Kingdom', accountNumber: 'GB29NWBK60161331926819', routing: 'NWBKGB2L', bankName: 'Northwind Bank · sandbox' },
  { country: 'Germany', accountNumber: 'DE89370400440532013000', routing: 'COBADEFFXXX', bankName: 'Alpine Commerce Bank · sandbox' },
];

const getSandboxBankName = (country: Country, accountNumber: string, routing: string): string | null => {
  const normalizedAccount = accountNumber.split(' ').join('').toUpperCase();
  const normalizedRouting = routing.trim().toUpperCase();
  return sandboxBankMatches.find((match) => match.country === country && match.accountNumber === normalizedAccount && match.routing === normalizedRouting)?.bankName ?? null;
};

const fallbackTransactions: Transaction[] = [
  { id: '1', transaction_date: '2019-12-18', description: 'Monthly telephone bill', transaction_type: 'payment', amount: 184, status: 'completed', running_balance: 15981050 },
  { id: '2', transaction_date: '2019-11-28', description: 'Electricity bill payment', transaction_type: 'payment', amount: 420, status: 'completed', running_balance: 15981234 },
  { id: '3', transaction_date: '2019-11-06', description: 'Steve Management', transaction_type: 'deposit', amount: 5000000, status: 'completed', running_balance: 15981654 },
  { id: '4', transaction_date: '2019-10-15', description: 'Internet subscription', transaction_type: 'payment', amount: 129, status: 'completed', running_balance: 10981654 },
  { id: '5', transaction_date: '2019-09-20', description: 'Maintenance expenses', transaction_type: 'payment', amount: 860, status: 'completed', running_balance: 10981783 },
  { id: '6', transaction_date: '2019-08-08', description: 'Chris', transaction_type: 'deposit', amount: 860000, status: 'completed', running_balance: 10982643 },
  { id: '7', transaction_date: '2019-07-02', description: 'Household utilities', transaction_type: 'payment', amount: 260, status: 'completed', running_balance: 10122643 },
  { id: '8', transaction_date: '2018-12-21', description: 'Monthly telephone bill', transaction_type: 'payment', amount: 178, status: 'completed', running_balance: 10122903 },
  { id: '9', transaction_date: '2018-06-11', description: 'Steve Management', transaction_type: 'deposit', amount: 2000000, status: 'completed', running_balance: 10123081 },
  { id: '10', transaction_date: '2017-09-03', description: 'Home maintenance', transaction_type: 'payment', amount: 1240, status: 'completed', running_balance: 8123081 },
  { id: '11', transaction_date: '2016-03-17', description: 'Electricity bill payment', transaction_type: 'payment', amount: 390, status: 'completed', running_balance: 8124321 },
  { id: '12', transaction_date: '2015-05-24', description: 'Internet subscription', transaction_type: 'payment', amount: 116, status: 'completed', running_balance: 8124711 },
];

const starterSupportMessages: SupportMessage[] = [
  { id: 'welcome', sender: 'support', body: 'Hello Jack, welcome to Discover support. How can we help you today?', created_at: '2026-12-22T08:30:00.000Z' },
];

const navigation: Array<{ id: Section; label: string; icon: LucideIcon }> = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'transactions', label: 'Transactions', icon: FileText },
  { id: 'transfer', label: 'Transfer & pay', icon: ArrowRightLeft },
  { id: 'support', label: 'Support', icon: Headphones },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(amount);

const formatDate = (value: string): string =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T12:00:00`));

const formatTime = (value: string): string =>
  new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(value));

function BrandMark({ dark = false }: { dark?: boolean }) {
  return (
    <div className={`brand-mark ${dark ? 'brand-mark-dark' : ''}`} aria-label="Discover Online Banking">
      <span className="brand-word">DISC</span><span className="brand-orb" /><span className="brand-word">VER</span>
    </div>
  );
}

function LoginPage({ onLogin }: { onLogin: (name: string) => void }) {
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    const { data, error: functionError } = await supabase.functions.invoke<{ success: boolean; accountHolderName?: string; message?: string }>('demo-login', {
      body: { userId, password },
    });
    setLoading(false);
    if (functionError || !data?.success || !data.accountHolderName) {
      setError('We couldn’t verify those details. Please check your User ID and password.');
      return;
    }
    if (remember) localStorage.setItem('discover-remembered-user', userId);
    onLogin(data.accountHolderName);
  };

  return (
    <main className="login-shell">
      <div className="login-topbar">
        <BrandMark />
        <div className="login-toplinks"><span>Personal</span><span>Small business</span><span>Help &amp; resources</span></div>
        <button className="top-link-button" type="button"><CircleHelp size={16} /> Help center</button>
      </div>
      <div className="login-layout">
        <section className="login-intro">
          <div className="intro-kicker"><span className="kicker-line" /> Secure online banking</div>
          <h1>Welcome to a simpler way to manage your money.</h1>
          <p>Get a clear view of your finances, pay bills, and move money with confidence from one secure place.</p>
          <div className="intro-points">
            <div><ShieldCheck size={18} /><span>Protected with enhanced security</span></div>
            <div><Sparkles size={18} /><span>Personalized insights at a glance</span></div>
          </div>
        </section>
        <section className="login-card-wrap">
          <div className="login-card">
            <div className="login-card-heading"><div><p className="eyebrow">Online banking</p><h2>Secure account login</h2></div><ShieldCheck className="login-shield" size={24} /></div>
            <p className="login-note">Sign in to access your accounts and recent activity.</p>
            <form onSubmit={handleSubmit}>
              <label className="field-label" htmlFor="user-id">User ID</label>
              <input id="user-id" value={userId} onChange={(event) => setUserId(event.target.value)} placeholder="Enter your User ID" autoComplete="username" />
              <label className="field-label" htmlFor="password">Password</label>
              <div className="password-field"><input id="password" type={showPassword ? 'text' : 'password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Enter your password" autoComplete="current-password" /><button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>
              <label className="remember-row"><input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} /><span>Remember me</span></label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="primary-button login-button" disabled={loading} type="submit">{loading ? 'Signing in…' : 'Log in'}<ArrowRightLeft size={16} /></button>
            </form>
            <div className="login-links"><button type="button">Forgot User ID?</button><span>·</span><button type="button">Forgot password?</button></div>
            <div className="register-prompt"><span>New to Discover?</span><button type="button">Register your account</button></div>
          </div>
          <div className="login-help"><MessageCircle size={17} /><span>Need help signing in?</span><button type="button">Contact customer support</button></div>
        </section>
      </div>
      <div className="login-footer"><span>© 2026 Discover Financial Services</span><span>Privacy &amp; security</span><span>Terms of use</span></div>
    </main>
  );
}

function Sidebar({ activeSection, onNavigate, collapsed, onClose }: { activeSection: Section; onNavigate: (section: Section) => void; collapsed: boolean; onClose?: () => void }) {
  return (
    <aside className={`app-sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-header"><BrandMark dark /><button className="mobile-close" type="button" onClick={onClose}><X size={20} /></button></div>
      <div className="profile-mini"><div className="avatar avatar-large">JW</div><div><strong>Jack Wagner</strong><span>Premier checking</span></div><ChevronDown size={15} /></div>
      <nav className="side-nav" aria-label="Main navigation">
        <span className="nav-label">Your money</span>
        {navigation.map(({ id, label, icon: Icon }) => <button className={`side-nav-item ${activeSection === id ? 'active' : ''}`} key={id} type="button" onClick={() => { onNavigate(id); onClose?.(); }}><Icon size={19} /><span>{label}</span>{id === 'support' && <span className="notification-dot" />}</button>)}
      </nav>
      <div className="sidebar-bottom"><div className="security-status"><ShieldCheck size={17} /><div><strong>Account protected</strong><span>Last checked today</span></div></div><button className="side-nav-item logout-item" type="button"><LogOut size={18} /><span>Sign out</span></button></div>
    </aside>
  );
}

function AppHeader({ onMenu, onSupport, onLogout }: { onMenu: () => void; onSupport: () => void; onLogout: () => void }) {
  return (
    <header className="app-header"><button className="menu-button" type="button" onClick={onMenu}><Menu size={22} /></button><div className="mobile-brand"><BrandMark /></div><div className="header-spacer" /><button className="header-icon-button" type="button" onClick={onSupport} aria-label="Open support"><MessageCircle size={19} /><span className="header-alert-dot" /></button><button className="header-icon-button" type="button" aria-label="Notifications"><Bell size={19} /></button><div className="header-profile"><div className="avatar">JW</div><div><strong>JACK WAGNER</strong><span>Personal banking</span></div><ChevronDown size={15} /></div><button className="header-logout" type="button" onClick={onLogout}><LogOut size={17} /></button></header>
  );
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action && <div className="heading-action">{action}</div>}</div>;
}

function Overview({ onNavigate, transactions }: { onNavigate: (section: Section) => void; transactions: Transaction[] }) {
  const [balanceVisible, setBalanceVisible] = useState(true);
  const recent = transactions.slice(0, 4);
  return <>
    <PageHeading eyebrow="Personal banking" title="Welcome back, Jack" description="Here’s your financial picture for Tuesday, December 22, 2026." action={<button className="outline-button" type="button" onClick={() => onNavigate('transactions')}><CalendarDays size={16} /> December 2026 <ChevronDown size={15} /></button>} />
    <section className="balance-hero">
      <div className="balance-main"><div className="balance-label"><span>Available balance</span><button className="balance-toggle" type="button" onClick={() => setBalanceVisible((visible) => !visible)}>{balanceVisible ? <EyeOff size={15} /> : <Eye size={15} />} {balanceVisible ? 'Hide' : 'Show'}</button></div><strong>{balanceVisible ? '$15,981,050.00' : '$••••••••'}</strong><span className="balance-sub"><span className="status-pulse" /> Updated just now</span></div>
      <div className="balance-details"><div><span>Current balance</span><strong>{balanceVisible ? '$15,981,050.00' : '$••••••••'}</strong></div><div><span>Pending</span><strong>$0.00</strong></div><div><span>Account ending</span><strong>•• 8841</strong></div></div>
    </section>
    <div className="quick-actions"><button type="button" onClick={() => onNavigate('transfer')}><span className="action-icon blue"><ArrowRightLeft size={20} /></span><span><strong>Transfer money</strong><small>Move money securely</small></span></button><button type="button" onClick={() => onNavigate('transfer')}><span className="action-icon orange"><ArrowUpFromLine size={20} /></span><span><strong>Withdraw</strong><small>Review withdrawal security</small></span></button><button type="button" onClick={() => onNavigate('support')}><span className="action-icon green"><Headphones size={20} /></span><span><strong>Get support</strong><small>Chat with our team</small></span></button></div>
    <div className="dashboard-grid top-grid"><section className="panel account-summary"><div className="panel-heading"><div><p className="eyebrow">Overview</p><h2>Account summary</h2></div><button type="button" className="text-button" onClick={() => onNavigate('transactions')}>View details <ArrowRightLeft size={14} /></button></div><div className="summary-account"><div className="account-icon"><Landmark size={21} /></div><div><strong>Discover Premier Checking</strong><span>Checking · •• 8841</span></div><span className="account-status">Active</span></div><div className="summary-lines"><div><span>Last statement balance</span><strong>$15,981,050.00</strong></div><div><span>Next statement date</span><strong>Jan 01, 2027</strong></div></div><button className="panel-footer-link" type="button" onClick={() => onNavigate('transactions')}>View recent activity <ArrowRightLeft size={14} /></button></section><section className="panel insight-panel"><div className="panel-heading"><div><p className="eyebrow">Your money</p><h2>Monthly cash flow</h2></div><button type="button" className="more-button" aria-label="More options"><MoreHorizontal size={19} /></button></div><div className="cashflow-total"><strong>$5,000,000.00</strong><span>Net movement this month</span></div><div className="mini-bars"><span className="bar short" /><span className="bar medium" /><span className="bar tall" /><span className="bar medium" /><span className="bar tallest" /><span className="bar tall" /><span className="bar medium" /><span className="bar short" /><span className="bar medium" /><span className="bar tallest" /><span className="bar tall" /><span className="bar medium" /></div><div className="chart-legend"><span><i className="legend-dot deposits" />Deposits <strong>$5.86M</strong></span><span><i className="legend-dot payments" />Payments <strong>$2.4K</strong></span></div></section></div>
    <div className="dashboard-grid bottom-grid"><section className="panel recent-panel"><div className="panel-heading"><div><p className="eyebrow">Account activity</p><h2>Recent transactions</h2></div><button type="button" className="text-button" onClick={() => onNavigate('transactions')}>See all <ArrowRightLeft size={14} /></button></div><div className="activity-list">{recent.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />)}</div><button className="panel-footer-link" type="button" onClick={() => onNavigate('transactions')}>View complete history <ArrowRightLeft size={14} /></button></section><section className="panel notification-panel"><div className="panel-heading"><div><p className="eyebrow">Stay informed</p><h2>Account notifications</h2></div><button type="button" className="more-button" aria-label="More options"><MoreHorizontal size={19} /></button></div><div className="notification-card"><div className="notification-icon"><ShieldCheck size={19} /></div><div><strong>Your account is protected</strong><p>Two-step verification is enabled for your profile.</p><button type="button" onClick={() => onNavigate('settings')}>Review security settings <ArrowRightLeft size={13} /></button></div></div><div className="notification-card"><div className="notification-icon soft"><Bell size={19} /></div><div><strong>Paperless statements</strong><p>Your latest statement is ready to view.</p><button type="button" onClick={() => onNavigate('transactions')}>View statement <ArrowRightLeft size={13} /></button></div></div></section></div>
  </>;
}

function TransactionRow({ transaction }: { transaction: Transaction }) {
  const isDeposit = transaction.transaction_type === 'deposit';
  return <div className="transaction-row"><div className={`transaction-icon ${isDeposit ? 'deposit-icon' : 'payment-icon'}`}>{isDeposit ? <ArrowDownToLine size={17} /> : <ArrowUpFromLine size={17} />}</div><div className="transaction-info"><strong>{transaction.description}</strong><span>{formatDate(transaction.transaction_date)} · {isDeposit ? 'Deposit' : 'Payment'}</span></div><div className="transaction-amount"><strong className={isDeposit ? 'positive' : ''}>{isDeposit ? '+' : '-'}{formatCurrency(transaction.amount)}</strong><span className={`transaction-status ${transaction.status}`}>{transaction.status}</span></div></div>;
}

function TransactionsPage({ transactions, onNavigate }: { transactions: Transaction[]; onNavigate: (section: Section) => void }) {
  const [search, setSearch] = useState('');
  const [type, setType] = useState<TransactionType>('all');
  const [year, setYear] = useState('all');
  const filtered = useMemo(() => transactions.filter((transaction) => {
    const matchesSearch = transaction.description.toLowerCase().includes(search.toLowerCase());
    const matchesType = type === 'all' || transaction.transaction_type === type;
    const matchesYear = year === 'all' || transaction.transaction_date.startsWith(year);
    return matchesSearch && matchesType && matchesYear;
  }), [transactions, search, type, year]);
  return <><PageHeading eyebrow="Activity" title="Transactions" description="Review deposits, payments, and account activity from 2015 through 2019." action={<button className="outline-button" type="button"><Download size={16} /> Download statement</button>} /><section className="panel transaction-panel"><div className="transaction-toolbar"><div className="search-field"><Search size={17} /><input aria-label="Search transactions" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search transactions" /></div><label className="select-field"><SlidersHorizontal size={16} /><select value={type} onChange={(event) => setType(event.target.value as TransactionType)}><option value="all">All activity</option><option value="deposit">Deposits</option><option value="payment">Payments</option><option value="withdrawal">Withdrawals</option></select></label><label className="select-field"><CalendarDays size={16} /><select value={year} onChange={(event) => setYear(event.target.value)}><option value="all">All years</option><option value="2019">2019</option><option value="2018">2018</option><option value="2017">2017</option><option value="2016">2016</option><option value="2015">2015</option></select></label></div><div className="transaction-summary"><span>{filtered.length} transactions found</span><span className="summary-note"><CheckCircle2 size={15} /> All balances are current</span></div><div className="transaction-table"><div className="table-head"><span>Date</span><span>Description</span><span>Type</span><span>Status</span><span className="align-right">Amount</span><span className="align-right">Running balance</span></div>{filtered.map((transaction) => <div className="table-row" key={transaction.id}><span>{formatDate(transaction.transaction_date)}</span><span className="table-description"><span className={`table-icon ${transaction.transaction_type === 'deposit' ? 'deposit-icon' : 'payment-icon'}`}>{transaction.transaction_type === 'deposit' ? <ArrowDownToLine size={15} /> : <ArrowUpFromLine size={15} />}</span><strong>{transaction.description}</strong></span><span className="type-pill">{transaction.transaction_type}</span><span><span className={`transaction-status ${transaction.status}`}>{transaction.status}</span></span><span className={`align-right amount-cell ${transaction.transaction_type === 'deposit' ? 'positive' : ''}`}>{transaction.transaction_type === 'deposit' ? '+' : '-'}{formatCurrency(transaction.amount)}</span><span className="align-right">{formatCurrency(transaction.running_balance)}</span></div>)}{filtered.length === 0 && <div className="empty-state"><Search size={24} /><strong>No transactions found</strong><span>Try changing your search or filters.</span></div>}</div></section><div className="transactions-note"><ShieldCheck size={18} /><span>For your security, we’ll never ask for your complete account number by email or text.</span><button type="button" onClick={() => onNavigate('support')}>Learn more</button></div></>;
}

function TransferPage({ onNavigate }: { onNavigate: (section: Section) => void }) {
  const [mode, setMode] = useState<'transfer' | 'withdraw'>('transfer');
  const [country, setCountry] = useState<Country>('United States');
  const [bank, setBank] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [routing, setRouting] = useState('');
  const [amount, setAmount] = useState('');
  const [accountDescription, setAccountDescription] = useState('');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferDescription, setTransferDescription] = useState('');
  const [otc, setOtc] = useState('');
  const [beneficiary, setBeneficiary] = useState<Beneficiary | null>(null);
  const [transferStep, setTransferStep] = useState<'details' | 'review'>('details');
  const [transferConfirmed, setTransferConfirmed] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [withdrawalNotice, setWithdrawalNotice] = useState(false);
  const isUnitedStates = country === 'United States';

  const verifyBeneficiary = () => {
    setVerificationError('');
    const normalizedAccount = accountNumber.split(' ').join('').toUpperCase();
    const normalizedRouting = routing.trim().toUpperCase();
    const accountValid = isUnitedStates ? /^\d{8,17}$/.test(normalizedAccount) : /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(normalizedAccount);
    const routingValid = isUnitedStates ? /^\d{9}$/.test(normalizedRouting) : /^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(normalizedRouting);
    const amountValid = /^\d+(\.\d{1,2})?$/.test(transferAmount) && Number(transferAmount) > 0;
    const descriptionValid = transferDescription.trim().length > 0;
    const identifiedBank = getSandboxBankName(country, normalizedAccount, normalizedRouting);
    if (!accountValid || !routingValid || !identifiedBank || !amountValid || !descriptionValid) {
      setBeneficiary(null);
      setVerificationError(isUnitedStates ? 'We couldn’t verify this beneficiary. Enter a supported test account, ABA routing number, transfer amount, and description.' : 'We couldn’t verify this beneficiary. Enter a supported test IBAN, BIC/SWIFT code, transfer amount, and description.');
      return;
    }
    setBank(identifiedBank);
    setBeneficiary({ accountHolder: 'Demo beneficiary · sandbox only', bankName: identifiedBank, maskedAccount: isUnitedStates ? `•••• ${normalizedAccount.slice(-4)}` : `${normalizedAccount.slice(0, 4)} •••• •••• ${normalizedAccount.slice(-4)}`, country, routing: normalizedRouting, status: 'Matched in sandbox test service' });
    setTransferStep('details');
    setTransferConfirmed(false);
  };

  const verifyWithdrawal = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setVerificationError('');
    setWithdrawalNotice(otc === '0008');
    if (otc !== '0008') setVerificationError('That OTC code could not be verified. Please contact customer support.');
  };

  return <><PageHeading eyebrow="Move money" title="Transfer & pay" description="Send money securely or review the verification required for a withdrawal." /><div className="mode-tabs"><button type="button" className={mode === 'transfer' ? 'active' : ''} onClick={() => { setMode('transfer'); setVerificationError(''); setWithdrawalNotice(false); setTransferStep('details'); setTransferConfirmed(false); }}>Bank transfer</button><button type="button" className={mode === 'withdraw' ? 'active' : ''} onClick={() => { setMode('withdraw'); setVerificationError(''); setBeneficiary(null); setTransferStep('details'); setTransferConfirmed(false); }}>Withdraw funds</button></div>{mode === 'transfer' ? <div className="transfer-layout"><section className="panel transfer-form-panel"><div className="panel-heading"><div><p className="eyebrow">Beneficiary verification</p><h2>Where should we send it?</h2></div><div className="secure-chip"><ShieldCheck size={14} /> Secure</div></div><p className="panel-description">Enter the destination details below. We’ll verify the format and match the bank using our authorized sandbox test service before you continue.</p><div className="form-grid"><label className="form-control full"><span>Country</span><select value={country} onChange={(event) => { setCountry(event.target.value as Country); setBank(''); setRouting(''); setBeneficiary(null); setTransferStep('details'); }}><option>United States</option><option>United Kingdom</option><option>Germany</option><option>France</option></select></label><div className="auto-bank-field"><span>Bank name</span><strong>{bank || 'Enter the account and routing details to identify the bank'}</strong><small>Automatically matched by the authorized sandbox test service.</small><div className="hidden-bank-options"><option value="">Select a bank</option>{isUnitedStates ? <><option>Chase Bank · sandbox</option><option>Bank of America · sandbox</option><option>Wells Fargo · sandbox</option></> : <><option>Barclays Bank · sandbox</option><option>Deutsche Bank · sandbox</option><option>BNP Paribas · sandbox</option></>}</div></div><label className="form-control full"><span>{isUnitedStates ? 'Destination account number' : 'IBAN'}</span><input value={accountNumber} onChange={(event) => { const nextValue = event.target.value; setAccountNumber(nextValue); setBank(getSandboxBankName(country, nextValue, routing) ?? ''); setBeneficiary(null); setTransferStep('details'); }} placeholder={isUnitedStates ? 'Enter account number' : 'e.g. GB29 NWBK 6016 1331 9268 19'} /></label>{isUnitedStates ? <label className="form-control full"><span>Routing number (ABA)</span><input inputMode="numeric" value={routing} onChange={(event) => { const nextValue = event.target.value; setRouting(nextValue); setBank(getSandboxBankName(country, accountNumber, nextValue) ?? ''); setBeneficiary(null); setTransferStep('details'); }} placeholder="9-digit routing number" /></label> : <label className="form-control full"><span>BIC / SWIFT code</span><input value={routing} onChange={(event) => { const nextValue = event.target.value; setRouting(nextValue); setBank(getSandboxBankName(country, accountNumber, nextValue) ?? ''); setBeneficiary(null); setTransferStep('details'); }} placeholder="Enter BIC / SWIFT code" /></label>}<label className="form-control full"><span>Transfer amount</span><div className="input-prefix"><span>$</span><input inputMode="decimal" value={transferAmount} onChange={(event) => { setTransferAmount(event.target.value); setBeneficiary(null); }} placeholder="0.00" /></div></label><label className="form-control full"><span>Transfer description</span><input value={transferDescription} onChange={(event) => { setTransferDescription(event.target.value); setBeneficiary(null); }} placeholder="What is this transfer for?" /></label></div>{verificationError && !withdrawalNotice && <div className="inline-error"><X size={16} />{verificationError}</div>}{beneficiary && <div className="verification-result"><div className="verification-result-head"><div><span className="result-label"><CheckCircle2 size={15} /> {beneficiary.status}</span><h3>Beneficiary details</h3></div><span className="sandbox-label">SANDBOX</span></div><div className="beneficiary-grid"><div><span>Account holder</span><strong>{beneficiary.accountHolder}</strong></div><div><span>Bank name</span><strong>{beneficiary.bankName}</strong></div><div><span>Account number</span><strong>{beneficiary.maskedAccount}</strong></div><div><span>Country</span><strong>{beneficiary.country}</strong></div><div className="full"><span>{isUnitedStates ? 'Routing number' : 'IBAN / BIC'}</span><strong>{beneficiary.routing}</strong></div></div><p className="sandbox-note">This is a realistic sample result from the authorized payment-provider sandbox. No live funds will move.</p><p className="provider-disclaimer">Only display an account holder’s name when it has been returned by an authorized verification provider with the required permissions. This sandbox does not verify real identities.</p></div>}{beneficiary && transferStep === 'review' && <div className="transfer-review"><div className="review-heading"><div><p className="eyebrow">Final review</p><h3>Confirm transfer details</h3></div><span className="sandbox-label">SIMULATED</span></div><div className="review-grid"><div><span>Beneficiary</span><strong>{beneficiary.accountHolder}</strong></div><div><span>Transfer amount</span><strong>{formatCurrency(Number(transferAmount))}</strong></div><div><span>Bank</span><strong>{beneficiary.bankName}</strong></div><div><span>Description</span><strong>{transferDescription}</strong></div></div>{transferConfirmed ? <div className="transfer-confirmed"><CheckCircle2 size={18} /><span>Transfer review confirmed. No funds were sent and your balance was not changed.</span></div> : <div className="review-actions"><button className="outline-button" type="button" onClick={() => setTransferStep('details')}>Edit details</button><button className="primary-button" type="button" onClick={() => setTransferConfirmed(true)}>Confirm transfer <Check size={16} /></button></div>}</div>}<div className="form-actions"><button className="outline-button" type="button" onClick={() => { setAccountNumber(''); setRouting(''); setBank(''); setTransferAmount(''); setTransferDescription(''); setBeneficiary(null); setTransferStep('details'); setTransferConfirmed(false); }}>Clear</button>{beneficiary && transferStep === 'details' ? <button className="primary-button" type="button" onClick={() => setTransferStep('review')}>Continue <ArrowRightLeft size={16} /></button> : !beneficiary ? <button className="primary-button" type="button" onClick={verifyBeneficiary}>Verify account <ShieldCheck size={16} /></button> : null}</div></section><aside className="transfer-aside"><div className="aside-card blue-aside"><div className="aside-icon"><CreditCard size={22} /></div><h3>Transfers made simple</h3><p>Verified details stay saved for this transfer so you can review them before anything is sent.</p><div className="aside-rule" /><span>Typical delivery: 1–3 business days</span></div><div className="aside-card"><h3>Need a hand?</h3><p>Our support team is here to help you with your transfer.</p><button className="text-button" type="button" onClick={() => onNavigate('support')}>Contact support <ArrowRightLeft size={14} /></button></div></aside></div> : <div className="withdraw-layout"><section className="panel transfer-form-panel"><div className="panel-heading"><div><p className="eyebrow">Security verification</p><h2>Verify your withdrawal</h2></div><div className="secure-chip"><ShieldCheck size={14} /> Protected</div></div><p className="panel-description">To help keep your money safe, confirm the withdrawal details and enter the one-time OTC code provided by customer support.</p><form onSubmit={verifyWithdrawal}><div className="form-grid"><label className="form-control full"><span>Withdrawal amount</span><div className="input-prefix"><span>$</span><input inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0.00" /></div></label><label className="form-control full"><span>Destination account</span><input value={accountNumber} onChange={(event) => setAccountNumber(event.target.value)} placeholder="Enter destination account" /></label><label className="form-control full"><span>Account description</span><input value={accountDescription} onChange={(event) => setAccountDescription(event.target.value)} placeholder="Add a note about this withdrawal" /></label><label className="form-control full"><span>OTC code</span><input inputMode="numeric" maxLength={4} value={otc} onChange={(event) => setOtc(event.target.value.replace(/\D/g, ''))} placeholder="Enter 4-digit code" /></label></div>{withdrawalNotice && <div className="security-notice"><div className="notice-mark"><ShieldCheck size={22} /></div><div><span className="notice-kicker">SECURITY NOTICE</span><h3>This OTC code has expired.</h3><p>No funds can be withdrawn or transferred.</p><button className="primary-button" type="button" onClick={() => onNavigate('support')}>Customer Support <Headphones size={16} /></button></div></div>}{verificationError && !withdrawalNotice && <div className="inline-error"><X size={16} />{verificationError}</div>}<div className="form-actions"><button className="outline-button" type="button" onClick={() => { setAmount(''); setAccountNumber(''); setAccountDescription(''); setOtc(''); setWithdrawalNotice(false); setVerificationError(''); onNavigate('overview'); }}><ArrowLeft size={15} /> Cancel Withdrawal</button><button className="primary-button" type="submit">Verify Code <ShieldCheck size={16} /></button></div></form></section><aside className="transfer-aside"><div className="aside-card orange-aside"><div className="aside-icon"><ShieldCheck size={22} /></div><h3>Your security comes first</h3><p>Never share your OTC code with anyone outside an official Discover support conversation.</p></div></aside></div>}</>;
}

function SupportPage({ messages, onSend }: { messages: SupportMessage[]; onSend: (body: string) => Promise<void> }) {
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    await onSend(body.trim());
    setBody('');
    setSending(false);
  };
  return <><PageHeading eyebrow="We’re here to help" title="Customer support" description="Send us a message and a specialist will reply in this secure conversation." action={<div className="support-open"><span className="status-pulse" /> Support is online</div>} /><div className="support-layout"><section className="panel chat-panel"><div className="chat-header"><div className="support-agent"><div className="agent-avatar"><Headphones size={19} /></div><div><strong>Discover support</strong><span>Usually replies within a few minutes</span></div></div><button className="more-button" type="button"><MoreHorizontal size={19} /></button></div><div className="chat-body"><div className="date-divider"><span>Today</span></div>{messages.map((message) => <div className={`message-row ${message.sender === 'customer' ? 'customer-message' : ''}`} key={message.id}><div className="message-avatar">{message.sender === 'customer' ? 'JW' : <Headphones size={14} />}</div><div><div className="message-bubble">{message.body}</div><span className="message-time">{formatTime(message.created_at)} · {message.sender === 'customer' ? 'You' : 'Discover support'}</span></div></div>)}</div><form className="chat-compose" onSubmit={handleSubmit}><input value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write a message…" aria-label="Support message" /><button type="submit" disabled={sending || !body.trim()} aria-label="Send message"><Send size={18} /></button></form></section><aside className="support-aside"><div className="panel support-info-card"><div className="info-card-icon"><ShieldCheck size={20} /></div><h3>Secure conversation</h3><p>Your messages are protected and saved to your support history so you can return to them anytime.</p><div className="support-detail"><span>Reference number</span><strong>DSC-8841-26</strong></div></div><div className="panel support-links-card"><h3>Helpful resources</h3><button type="button"><CircleHelp size={17} /> Help center <ArrowRightLeft size={14} /></button><button type="button"><FileText size={17} /> Security &amp; privacy <ArrowRightLeft size={14} /></button></div></aside></div></>;
}

function SettingsPage() {
  const [category, setCategory] = useState('Personal information');
  const categories = ['Personal information', 'Security settings', 'Account preferences', 'Privacy & communication'];
  return <><PageHeading eyebrow="Your profile" title="Settings" description="Manage your personal details, security, and communication preferences." /><div className="settings-layout"><aside className="settings-nav panel">{categories.map((item) => <button type="button" className={category === item ? 'active' : ''} onClick={() => setCategory(item)} key={item}><span>{item}</span><ArrowRightLeft size={15} /></button>)}</aside><section className="panel settings-content">{category === 'Personal information' && <><div className="settings-section-title"><div><p className="eyebrow">Personal information</p><h2>Profile details</h2></div><button className="outline-button" type="button">Edit details</button></div><div className="profile-banner"><div className="avatar avatar-profile">JW</div><div><h3>JACK WAGNER</h3><span>Premier checking customer since 2015</span></div><CheckCircle2 size={19} /></div><div className="settings-fields"><SettingField label="Account holder name" value="JACK WAGNER" /><SettingField label="Email address" value="jack.wagner@example.com" /><SettingField label="Residential address" value="••••••••••••••••" /><SettingField label="Phone number" value="+1 (•••) •••-8841" /></div></>}{category === 'Security settings' && <><SettingsTitle eyebrow="Security settings" title="Keep your account protected" /><div className="security-setting-list"><SettingAction icon={ShieldCheck} title="Two-factor authentication" description="Add an extra layer of protection when you sign in." value="Enabled" /><SettingAction icon={Settings} title="Change password" description="Update your password regularly to keep your account secure." value="Update" /><SettingAction icon={FileText} title="Login history" description="Review recent devices and sign-in activity." value="View history" /><SettingAction icon={Bell} title="Security notifications" description="Receive alerts about important account activity." value="On" /></div></>}{category === 'Account preferences' && <><SettingsTitle eyebrow="Account preferences" title="Make banking work for you" /><div className="settings-fields"><SettingField label="Language" value="English (United States)" /><SettingField label="Currency display" value="USD — US Dollar" /><SettingField label="Time zone" value="Eastern Time (ET)" /><SettingField label="Dashboard preferences" value="Show account activity" /></div></>}{category === 'Privacy & communication' && <><SettingsTitle eyebrow="Privacy & communication" title="Choose how we stay in touch" /><div className="security-setting-list"><SettingAction icon={SlidersHorizontal} title="Notification preferences" description="Choose the alerts you receive from us." value="Manage" /><SettingAction icon={MessageCircle} title="Contact preferences" description="Set your preferred communication channels." value="Manage" /><SettingAction icon={ShieldCheck} title="Privacy settings" description="Review the data and privacy choices for your account." value="Review" /><SettingAction icon={CircleHelp} title="Help and support" description="Get answers or start a secure conversation." value="Open" /></div></>}</section></div></>;
}

function SettingsTitle({ eyebrow, title }: { eyebrow: string; title: string }) { return <div className="settings-section-title"><div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div><button className="more-button" type="button"><MoreHorizontal size={19} /></button></div>; }
function SettingField({ label, value }: { label: string; value: string }) { return <div className="setting-field"><span>{label}</span><strong>{value}</strong></div>; }
function SettingAction({ icon: Icon, title, description, value }: { icon: LucideIcon; title: string; description: string; value: string }) { return <div className="setting-action"><div className="setting-action-icon"><Icon size={18} /></div><div><strong>{title}</strong><span>{description}</span></div><button type="button">{value}<ArrowRightLeft size={14} /></button></div>; }

function App() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [customerName, setCustomerName] = useState('JACK WAGNER');
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>(fallbackTransactions);
  const [supportMessages, setSupportMessages] = useState<SupportMessage[]>(starterSupportMessages);
  const [anonymousUserId, setAnonymousUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!loggedIn) return;
    let channel: ReturnType<typeof supabase.channel> | null = null;
    const initializeData = async () => {
      const transactionResult = await supabase.from('bank_transactions').select('id, transaction_date, description, transaction_type, amount, status, running_balance').eq('account_key', 'jack-wagner').order('transaction_date', { ascending: false });
      if (!transactionResult.error && transactionResult.data?.length) setTransactions(transactionResult.data as Transaction[]);
      let session = (await supabase.auth.getSession()).data.session;
      if (!session) session = (await supabase.auth.signInAnonymously()).data.session;
      if (!session) return;
      setAnonymousUserId(session.user.id);
      const messageResult = await supabase.from('support_messages').select('id, sender, body, created_at').eq('user_id', session.user.id).order('created_at', { ascending: true });
      if (!messageResult.error && messageResult.data?.length) setSupportMessages(messageResult.data as SupportMessage[]);
      channel = supabase.channel(`support-${session.user.id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'support_messages', filter: `user_id=eq.${session.user.id}` }, (payload) => {
        const incoming = payload.new as SupportMessage;
        setSupportMessages((current) => current.some((message) => message.id === incoming.id) ? current : [...current, incoming]);
      }).subscribe();
    };
    void initializeData();
    return () => { if (channel) void supabase.removeChannel(channel); };
  }, [loggedIn]);

  const handleSendMessage = async (body: string) => {
    const optimistic: SupportMessage = { id: `local-${Date.now()}`, sender: 'customer', body, created_at: new Date().toISOString() };
    setSupportMessages((current) => [...current, optimistic]);
    if (!anonymousUserId) return;
    const { data, error } = await supabase.from('support_messages').insert({ body, sender: 'customer' }).select('id, sender, body, created_at').maybeSingle();
    if (!error && data) setSupportMessages((current) => current.map((message) => message.id === optimistic.id ? data as SupportMessage : message));
  };

  if (!loggedIn) return <LoginPage onLogin={(name) => { setCustomerName(name); setLoggedIn(true); }} />;

  const activePage = activeSection === 'overview' ? <Overview onNavigate={setActiveSection} transactions={transactions} /> : activeSection === 'transactions' ? <TransactionsPage transactions={transactions} onNavigate={setActiveSection} /> : activeSection === 'transfer' ? <TransferPage onNavigate={setActiveSection} /> : activeSection === 'support' ? <SupportPage messages={supportMessages} onSend={handleSendMessage} /> : <SettingsPage />;
  return <div className="app-shell"><div className={`sidebar-overlay ${sidebarOpen ? 'visible' : ''}`} onClick={() => setSidebarOpen(false)} /><div className={`sidebar-drawer ${sidebarOpen ? 'open' : ''}`}><Sidebar activeSection={activeSection} onNavigate={setActiveSection} collapsed={false} onClose={() => setSidebarOpen(false)} /></div><div className="desktop-sidebar"><Sidebar activeSection={activeSection} onNavigate={setActiveSection} collapsed={false} /></div><div className="app-main"><AppHeader onMenu={() => setSidebarOpen(true)} onSupport={() => setActiveSection('support')} onLogout={() => { setLoggedIn(false); setActiveSection('overview'); setSupportMessages(starterSupportMessages); }} /><main className="page-content">{activePage}</main><footer className="app-footer"><span>© 2026 Discover Financial Services</span><span>Member FDIC</span><span>Equal Housing Lender</span><span className="footer-secure"><ShieldCheck size={14} /> Secure session</span></footer></div><span className="sr-only">Logged in as {customerName}</span></div>;
}

export default App;
