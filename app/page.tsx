'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { listSchedules, pauseSchedule, resumeSchedule, getScheduleLogs, cronToHuman, type Schedule, type ExecutionLog } from '@/lib/scheduler'
import { HiOutlineChartBar, HiOutlineClock, HiOutlineMail, HiOutlineRefresh, HiOutlinePlus, HiOutlineSearch, HiOutlinePlay, HiOutlinePause, HiOutlineX, HiOutlineExclamation, HiOutlineDocumentText, HiOutlineChevronDown, HiOutlineChevronUp, HiOutlineChevronRight, HiOutlineEye, HiOutlineArrowRight } from 'react-icons/hi'
import { RiStockLine, RiDashboardLine } from 'react-icons/ri'
import { BsGraphUpArrow, BsLightbulb } from 'react-icons/bs'
import { IoMdPulse } from 'react-icons/io'
import { FiActivity, FiAlertTriangle, FiTarget, FiSettings, FiList, FiBarChart2, FiClock, FiCheckCircle, FiXCircle, FiLoader } from 'react-icons/fi'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MANAGER_AGENT_ID = '69996b92059cef658bf46ced'
const SCHEDULE_ID = '69996b99399dfadeac37e3a7'

const AGENT_INFO = [
  { id: '69996b92059cef658bf46ced', name: 'Stock Analysis Coordinator', role: 'Manager - orchestrates workflow' },
  { id: '69996b69ceed43b6522c45a2', name: 'Market Data Agent', role: 'Fetches prices & technical indicators' },
  { id: '69996b699f3636d6dd8097fb', name: 'News & Sentiment Agent', role: 'Analyzes news & market sentiment' },
  { id: '69996b693f15947a386b5b8a', name: 'Synthesis Agent', role: 'Generates recommendations & outlook' },
]

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface StockItem {
  symbol: string
  name: string
  sector: string
  dateAdded: string
}

interface Report {
  id: string
  date: string
  report_summary: string
  market_overview: string
  stock_analyses: string
  sentiment_summary: string
  risk_alerts: string
  opportunities: string
  portfolio_recommendations: string
  email_status: string
  stocks_analyzed: string
  report_timestamp: string
}

// ---------------------------------------------------------------------------
// Stock database
// ---------------------------------------------------------------------------

const STOCK_DATABASE: Record<string, { name: string; sector: string }> = {
  'AAPL': { name: 'Apple Inc.', sector: 'Technology' },
  'GOOGL': { name: 'Alphabet Inc.', sector: 'Technology' },
  'MSFT': { name: 'Microsoft Corp.', sector: 'Technology' },
  'AMZN': { name: 'Amazon.com Inc.', sector: 'Consumer Cyclical' },
  'TSLA': { name: 'Tesla Inc.', sector: 'Automotive' },
  'NVDA': { name: 'NVIDIA Corp.', sector: 'Technology' },
  'META': { name: 'Meta Platforms', sector: 'Technology' },
  'NFLX': { name: 'Netflix Inc.', sector: 'Communication' },
  'JPM': { name: 'JPMorgan Chase', sector: 'Financial' },
  'V': { name: 'Visa Inc.', sector: 'Financial' },
  'JNJ': { name: 'Johnson & Johnson', sector: 'Healthcare' },
  'WMT': { name: 'Walmart Inc.', sector: 'Consumer Defensive' },
  'PG': { name: 'Procter & Gamble', sector: 'Consumer Defensive' },
  'MA': { name: 'Mastercard', sector: 'Financial' },
  'HD': { name: 'Home Depot', sector: 'Consumer Cyclical' },
  'DIS': { name: 'Walt Disney', sector: 'Communication' },
  'BAC': { name: 'Bank of America', sector: 'Financial' },
  'XOM': { name: 'Exxon Mobil', sector: 'Energy' },
  'PFE': { name: 'Pfizer Inc.', sector: 'Healthcare' },
  'KO': { name: 'Coca-Cola', sector: 'Consumer Defensive' },
  'INTC': { name: 'Intel Corp.', sector: 'Technology' },
  'AMD': { name: 'AMD', sector: 'Technology' },
  'CRM': { name: 'Salesforce', sector: 'Technology' },
  'UBER': { name: 'Uber Technologies', sector: 'Technology' },
  'PYPL': { name: 'PayPal Holdings', sector: 'Financial' },
  'SQ': { name: 'Block Inc.', sector: 'Financial' },
  'COIN': { name: 'Coinbase Global', sector: 'Financial' },
  'PLTR': { name: 'Palantir Technologies', sector: 'Technology' },
  'SNOW': { name: 'Snowflake Inc.', sector: 'Technology' },
  'SPOT': { name: 'Spotify Technology', sector: 'Communication' },
}

const DEFAULT_STOCKS: StockItem[] = [
  { symbol: 'AAPL', name: 'Apple Inc.', sector: 'Technology', dateAdded: '2026-02-21T00:00:00.000Z' },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', sector: 'Technology', dateAdded: '2026-02-21T00:00:00.000Z' },
  { symbol: 'MSFT', name: 'Microsoft Corp.', sector: 'Technology', dateAdded: '2026-02-21T00:00:00.000Z' },
  { symbol: 'AMZN', name: 'Amazon.com Inc.', sector: 'Consumer Cyclical', dateAdded: '2026-02-21T00:00:00.000Z' },
  { symbol: 'TSLA', name: 'Tesla Inc.', sector: 'Automotive', dateAdded: '2026-02-21T00:00:00.000Z' },
  { symbol: 'NVDA', name: 'NVIDIA Corp.', sector: 'Technology', dateAdded: '2026-02-21T00:00:00.000Z' },
  { symbol: 'META', name: 'Meta Platforms', sector: 'Technology', dateAdded: '2026-02-21T00:00:00.000Z' },
  { symbol: 'NFLX', name: 'Netflix Inc.', sector: 'Communication', dateAdded: '2026-02-21T00:00:00.000Z' },
]

// ---------------------------------------------------------------------------
// Sample data for demo
// ---------------------------------------------------------------------------

const SAMPLE_REPORT: Report = {
  id: 'sample-1',
  date: '2026-02-21T07:00:00.000Z',
  report_summary: '## Daily Market Briefing - February 21, 2026\n\nMarkets showed mixed signals today with tech stocks leading gains while energy sector faced headwinds. The S&P 500 rose 0.4% to 6,142, driven by strong earnings from NVDA and MSFT. Key highlights:\n\n- **NVDA** surged 5.2% on AI chip demand forecast exceeding expectations\n- **TSLA** declined 2.1% amid production concerns at Berlin Gigafactory\n- **AAPL** gained 1.8% on Vision Pro 2 announcement buzz\n- Overall market sentiment: **Cautiously Bullish**',
  market_overview: '## Market Overview\n\n### Major Indices\n- **S&P 500**: 6,142.30 (+0.42%)\n- **NASDAQ**: 19,847.55 (+0.68%)\n- **DOW**: 44,218.90 (+0.15%)\n\n### Key Themes\n1. **AI Infrastructure Spending** continues to drive semiconductor stocks higher\n2. **Federal Reserve** maintained rates, signaling potential cut in Q2\n3. **Treasury yields** dipped to 4.12% on softer inflation data\n4. **USD** weakened against EUR and JPY\n\n### Sector Performance\n- Technology: +1.2%\n- Healthcare: +0.5%\n- Consumer Discretionary: +0.3%\n- Energy: -0.8%\n- Utilities: -0.2%',
  stock_analyses: '## Individual Stock Analysis\n\n### AAPL - Apple Inc.\n- **Price**: $242.85 (+1.8%)\n- **Volume**: 52.3M (above average)\n- **RSI**: 62.4 (neutral-bullish)\n- **Signal**: BUY - Vision Pro 2 catalyst, strong services revenue growth\n\n### GOOGL - Alphabet Inc.\n- **Price**: $189.42 (+0.9%)\n- **Volume**: 28.1M (average)\n- **RSI**: 55.8 (neutral)\n- **Signal**: HOLD - Gemini 3.0 launch pending, cloud growth steady\n\n### MSFT - Microsoft Corp.\n- **Price**: $478.20 (+1.4%)\n- **Volume**: 22.7M (average)\n- **RSI**: 58.3 (neutral-bullish)\n- **Signal**: BUY - Azure AI revenue exceeding estimates\n\n### AMZN - Amazon.com Inc.\n- **Price**: $215.60 (+0.6%)\n- **Volume**: 35.2M (below average)\n- **RSI**: 51.2 (neutral)\n- **Signal**: HOLD - AWS growth stable, retail margins improving\n\n### TSLA - Tesla Inc.\n- **Price**: $342.15 (-2.1%)\n- **Volume**: 68.4M (high)\n- **RSI**: 44.6 (neutral-bearish)\n- **Signal**: CAUTION - Production delays at Berlin factory\n\n### NVDA - NVIDIA Corp.\n- **Price**: $892.30 (+5.2%)\n- **Volume**: 45.8M (high)\n- **RSI**: 71.2 (overbought)\n- **Signal**: BUY - Blackwell Ultra demand exceeding supply\n\n### META - Meta Platforms\n- **Price**: $612.45 (+1.1%)\n- **Volume**: 18.9M (average)\n- **RSI**: 59.7 (neutral-bullish)\n- **Signal**: BUY - Threads monetization ramping up\n\n### NFLX - Netflix Inc.\n- **Price**: $945.80 (+0.3%)\n- **Volume**: 5.2M (low)\n- **RSI**: 53.4 (neutral)\n- **Signal**: HOLD - Subscriber growth plateauing in US',
  sentiment_summary: '## Market Sentiment Analysis\n\n### Overall Sentiment: Cautiously Bullish\n\n**Positive Drivers:**\n- Strong Q4 earnings season with 78% of S&P 500 beating estimates\n- AI infrastructure spending continues to accelerate\n- Fed signaling potential rate cuts in H1 2026\n- Consumer spending remains resilient\n\n**Negative Factors:**\n- Geopolitical tensions in Eastern Europe\n- China economic slowdown concerns\n- Elevated valuations in tech sector\n- Oil price volatility\n\n**Social Sentiment:**\n- Reddit/Twitter bullish on: NVDA, AAPL, PLTR\n- Reddit/Twitter bearish on: TSLA, DIS\n- Most discussed: NVDA earnings, Fed policy, AI stocks',
  risk_alerts: '## Risk Alerts\n\n### HIGH RISK\n- **TSLA**: Berlin Gigafactory production halt reported - potential 15% revenue impact for Q1\n- **Sector Rotation**: Money flowing from growth to value - watch for momentum shift\n\n### MEDIUM RISK\n- **NVDA**: RSI at 71.2 indicates overbought - potential pullback after earnings euphoria fades\n- **Interest Rate Sensitivity**: Any hawkish Fed surprise could trigger tech selloff\n- **China Exposure**: AAPL and NVDA have significant China revenue (~20%)\n\n### LOW RISK\n- **Earnings Season Tail**: Most major tech earnings complete - limited catalyst ahead\n- **Currency**: USD weakness benefiting international revenue but watch for reversal',
  opportunities: '## Investment Opportunities\n\n### Top Picks\n1. **NVDA** - Despite overbought RSI, AI infrastructure spending thesis remains intact. Consider buying dips below $870\n2. **AAPL** - Vision Pro 2 catalyst approaching. Services segment growing 18% YoY. Entry below $240\n3. **MSFT** - Azure AI momentum accelerating. Most diversified AI play. Strong buy on any pullback\n\n### Emerging Themes\n- **AI Edge Computing**: Look at AMD, QCOM for AI-at-the-edge plays\n- **Healthcare AI**: JNJ and PFE investing heavily in AI drug discovery\n- **Cybersecurity**: Growing spend amid geopolitical tensions\n\n### Contrarian Play\n- **TSLA** at $342 represents value if Berlin issues resolve quickly. High risk/high reward setup with FSD v13 launch imminent',
  portfolio_recommendations: '## Portfolio Recommendations\n\n### Action Items\n1. **Increase** NVDA position by 2% on next dip below $870\n2. **Initiate** AAPL position ahead of Vision Pro 2 event\n3. **Hold** MSFT, GOOGL, AMZN - core positions remain solid\n4. **Reduce** TSLA exposure by 1% until Berlin situation clarifies\n5. **Watch** AMD for entry below $180 as AI edge thesis develops\n\n### Portfolio Allocation Suggestion\n- **Core Growth** (60%): MSFT, GOOGL, AMZN, META\n- **High Conviction** (25%): NVDA, AAPL\n- **Speculative** (10%): TSLA, NFLX\n- **Cash Reserve** (5%): Dry powder for opportunities\n\n### Risk Management\n- Set stop-loss on TSLA at $320 (-6.5%)\n- Consider protective puts on NVDA above $900\n- Rebalance if any single position exceeds 15% of portfolio',
  email_status: 'Email sent successfully to user@example.com at 7:02 AM ET',
  stocks_analyzed: 'AAPL, GOOGL, MSFT, AMZN, TSLA, NVDA, META, NFLX',
  report_timestamp: '2026-02-21T07:00:00-05:00',
}

// ---------------------------------------------------------------------------
// Markdown renderer
// ---------------------------------------------------------------------------

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold text-foreground">{part}</strong>
    ) : (
      <span key={i}>{part}</span>
    )
  )
}

function renderMarkdown(text: string): React.ReactNode {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-4 mb-1 text-accent">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-4 mb-2 text-foreground">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-5 mb-2 text-foreground">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-muted-foreground">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-muted-foreground">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm text-muted-foreground leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Helper: format date
// ---------------------------------------------------------------------------

function formatDate(dateStr: string): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  } catch {
    return dateStr
  }
}

function formatShortDate(dateStr: string): string {
  if (!dateStr) return 'N/A'
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  } catch {
    return dateStr
  }
}

// ---------------------------------------------------------------------------
// Section icons mapping
// ---------------------------------------------------------------------------

function getSectionIcon(key: string) {
  switch (key) {
    case 'market_overview': return <FiBarChart2 className="w-4 h-4" />
    case 'stock_analyses': return <RiStockLine className="w-4 h-4" />
    case 'sentiment_summary': return <FiActivity className="w-4 h-4" />
    case 'risk_alerts': return <FiAlertTriangle className="w-4 h-4" />
    case 'opportunities': return <BsLightbulb className="w-4 h-4" />
    case 'portfolio_recommendations': return <FiTarget className="w-4 h-4" />
    default: return <HiOutlineDocumentText className="w-4 h-4" />
  }
}

function getSectionLabel(key: string): string {
  switch (key) {
    case 'market_overview': return 'Market Overview'
    case 'stock_analyses': return 'Stock Analyses'
    case 'sentiment_summary': return 'Sentiment Summary'
    case 'risk_alerts': return 'Risk Alerts'
    case 'opportunities': return 'Opportunities'
    case 'portfolio_recommendations': return 'Portfolio Recommendations'
    default: return key
  }
}

// ---------------------------------------------------------------------------
// Sector colors
// ---------------------------------------------------------------------------

function sectorColor(sector: string): string {
  switch (sector) {
    case 'Technology': return 'bg-emerald-500/20 text-emerald-400'
    case 'Consumer Cyclical': return 'bg-amber-500/20 text-amber-400'
    case 'Automotive': return 'bg-blue-500/20 text-blue-400'
    case 'Communication': return 'bg-purple-500/20 text-purple-400'
    case 'Financial': return 'bg-cyan-500/20 text-cyan-400'
    case 'Healthcare': return 'bg-rose-500/20 text-rose-400'
    case 'Consumer Defensive': return 'bg-orange-500/20 text-orange-400'
    case 'Energy': return 'bg-yellow-500/20 text-yellow-400'
    default: return 'bg-muted text-muted-foreground'
  }
}

// ---------------------------------------------------------------------------
// Sidebar Nav Item
// ---------------------------------------------------------------------------

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${active ? 'bg-accent/15 text-accent shadow-sm shadow-accent/10' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}

// ---------------------------------------------------------------------------
// Collapsible report section
// ---------------------------------------------------------------------------

function ReportSection({ sectionKey, content, expanded, onToggle }: { sectionKey: string; content: string; expanded: boolean; onToggle: () => void }) {
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button onClick={onToggle} className="w-full flex items-center justify-between px-4 py-3 bg-secondary/30 hover:bg-secondary/50 transition-colors">
        <div className="flex items-center gap-2.5">
          <span className="text-accent">{getSectionIcon(sectionKey)}</span>
          <span className="font-semibold text-sm text-foreground">{getSectionLabel(sectionKey)}</span>
        </div>
        {expanded ? <HiOutlineChevronUp className="w-4 h-4 text-muted-foreground" /> : <HiOutlineChevronDown className="w-4 h-4 text-muted-foreground" />}
      </button>
      {expanded && (
        <div className="px-4 py-4 border-t border-border/50">
          {content ? renderMarkdown(content) : <p className="text-sm text-muted-foreground italic">No data available for this section.</p>}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page
// ---------------------------------------------------------------------------

export default function Page() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<'dashboard' | 'watchlist' | 'history' | 'settings'>('dashboard')

  // Watchlist
  const [watchlist, setWatchlist] = useState<StockItem[]>(DEFAULT_STOCKS)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSearchDropdown, setShowSearchDropdown] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // Reports
  const [reports, setReports] = useState<Report[]>([])
  const [currentReport, setCurrentReport] = useState<Report | null>(null)
  const [selectedHistoryReport, setSelectedHistoryReport] = useState<Report | null>(null)

  // Analysis state
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Report sections expand/collapse
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    market_overview: true,
    stock_analyses: false,
    sentiment_summary: false,
    risk_alerts: false,
    opportunities: false,
    portfolio_recommendations: false,
  })

  // Settings
  const [deliveryEmail, setDeliveryEmail] = useState('user@example.com')
  const [lastRunTime, setLastRunTime] = useState<string | null>(null)

  // Schedule
  const [scheduleData, setScheduleData] = useState<Schedule[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [executionLogs, setExecutionLogs] = useState<ExecutionLog[]>([])
  const [logsLoading, setLogsLoading] = useState(false)
  const [scheduleToggling, setScheduleToggling] = useState(false)
  const [scheduleMessage, setScheduleMessage] = useState<string | null>(null)

  // Sample data toggle
  const [showSampleData, setShowSampleData] = useState(false)

  // Mounted state
  const [mounted, setMounted] = useState(false)

  // ---------------------------------------------------------------------------
  // Load from localStorage on mount
  // ---------------------------------------------------------------------------

  useEffect(() => {
    setMounted(true)
    try {
      const savedWatchlist = localStorage.getItem('stockpulse_watchlist')
      if (savedWatchlist) {
        const parsed = JSON.parse(savedWatchlist)
        if (Array.isArray(parsed) && parsed.length > 0) setWatchlist(parsed)
      }
      const savedReports = localStorage.getItem('stockpulse_reports')
      if (savedReports) {
        const parsed = JSON.parse(savedReports)
        if (Array.isArray(parsed)) {
          setReports(parsed)
          if (parsed.length > 0) setCurrentReport(parsed[0])
        }
      }
      const savedEmail = localStorage.getItem('stockpulse_email')
      if (savedEmail) setDeliveryEmail(savedEmail)
      const savedLastRun = localStorage.getItem('stockpulse_last_run')
      if (savedLastRun) setLastRunTime(savedLastRun)
    } catch {
      // Silently handle localStorage errors
    }
  }, [])

  // ---------------------------------------------------------------------------
  // Close search dropdown on click outside
  // ---------------------------------------------------------------------------

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSearchDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ---------------------------------------------------------------------------
  // Persist watchlist
  // ---------------------------------------------------------------------------

  const updateWatchlist = useCallback((newList: StockItem[]) => {
    setWatchlist(newList)
    try { localStorage.setItem('stockpulse_watchlist', JSON.stringify(newList)) } catch {}
  }, [])

  // ---------------------------------------------------------------------------
  // Toggle report section
  // ---------------------------------------------------------------------------

  const toggleSection = useCallback((key: string) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }))
  }, [])

  // ---------------------------------------------------------------------------
  // Run analysis
  // ---------------------------------------------------------------------------

  const handleRunAnalysis = useCallback(async () => {
    setIsAnalyzing(true)
    setAnalysisError(null)
    setActiveAgentId(MANAGER_AGENT_ID)

    const stockSymbols = watchlist.map(s => s.symbol).join(', ')
    const message = `Run the daily stock analysis for the watchlist: ${stockSymbols}. Analyze market data, news sentiment, and provide synthesis with recommendations. Send the morning briefing email to ${deliveryEmail}.`

    try {
      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      if (result.success) {
        const parsed = parseLLMJson(result.response)

        let data = parsed
        if (data?.result && typeof data.result === 'object') {
          data = data.result
        }
        if (data?.response?.result && typeof data.response.result === 'object') {
          data = data.response.result
        }

        const now = new Date().toISOString()
        const newReport: Report = {
          id: Date.now().toString(),
          date: now,
          report_summary: data?.report_summary || data?.reportSummary || '',
          market_overview: data?.market_overview || data?.marketOverview || '',
          stock_analyses: data?.stock_analyses || data?.stockAnalyses || '',
          sentiment_summary: data?.sentiment_summary || data?.sentimentSummary || '',
          risk_alerts: data?.risk_alerts || data?.riskAlerts || '',
          opportunities: data?.opportunities || '',
          portfolio_recommendations: data?.portfolio_recommendations || data?.portfolioRecommendations || '',
          email_status: data?.email_status || data?.emailStatus || '',
          stocks_analyzed: data?.stocks_analyzed || data?.stocksAnalyzed || stockSymbols,
          report_timestamp: data?.report_timestamp || data?.reportTimestamp || now,
        }

        const updatedReports = [newReport, ...reports]
        setReports(updatedReports)
        setCurrentReport(newReport)
        setLastRunTime(now)
        try {
          localStorage.setItem('stockpulse_reports', JSON.stringify(updatedReports))
          localStorage.setItem('stockpulse_last_run', now)
        } catch {}
      } else {
        setAnalysisError(result?.error || 'Analysis failed. Please try again.')
      }
    } catch {
      setAnalysisError('Network error. Please check your connection and try again.')
    }

    setIsAnalyzing(false)
    setActiveAgentId(null)
  }, [watchlist, deliveryEmail, reports])

  // ---------------------------------------------------------------------------
  // Schedule management
  // ---------------------------------------------------------------------------

  const loadSchedules = useCallback(async () => {
    setScheduleLoading(true)
    const result = await listSchedules({ agentId: MANAGER_AGENT_ID })
    if (result.success && Array.isArray(result.schedules)) {
      setScheduleData(result.schedules)
    }
    setScheduleLoading(false)
  }, [])

  const loadLogs = useCallback(async () => {
    setLogsLoading(true)
    const result = await getScheduleLogs(SCHEDULE_ID)
    if (result.success && Array.isArray(result.executions)) {
      setExecutionLogs(result.executions)
    }
    setLogsLoading(false)
  }, [])

  const toggleScheduleActive = useCallback(async () => {
    const schedule = scheduleData.find(s => s.id === SCHEDULE_ID)
    if (!schedule) {
      setScheduleMessage('Schedule not found. Please refresh.')
      return
    }
    setScheduleToggling(true)
    setScheduleMessage(null)
    const result = schedule.is_active
      ? await pauseSchedule(schedule.id)
      : await resumeSchedule(schedule.id)
    if (result.success) {
      setScheduleMessage(schedule.is_active ? 'Schedule paused successfully.' : 'Schedule resumed successfully.')
      await loadSchedules()
    } else {
      setScheduleMessage('Failed to toggle schedule. Please try again.')
    }
    setScheduleToggling(false)
  }, [scheduleData, loadSchedules])

  useEffect(() => {
    if (activeScreen === 'settings') {
      loadSchedules()
      loadLogs()
    }
  }, [activeScreen, loadSchedules, loadLogs])

  // ---------------------------------------------------------------------------
  // Search stocks for watchlist
  // ---------------------------------------------------------------------------

  const searchResults = searchQuery.trim().length > 0
    ? Object.entries(STOCK_DATABASE)
        .filter(([symbol, info]) => {
          const q = searchQuery.toUpperCase()
          const alreadyInList = watchlist.some(s => s.symbol === symbol)
          return !alreadyInList && (symbol.includes(q) || info.name.toUpperCase().includes(q))
        })
        .slice(0, 8)
    : []

  const addStock = useCallback((symbol: string) => {
    const info = STOCK_DATABASE[symbol]
    if (!info) return
    const newStock: StockItem = {
      symbol,
      name: info.name,
      sector: info.sector,
      dateAdded: new Date().toISOString(),
    }
    updateWatchlist([...watchlist, newStock])
    setSearchQuery('')
    setShowSearchDropdown(false)
  }, [watchlist, updateWatchlist])

  const removeStock = useCallback((symbol: string) => {
    updateWatchlist(watchlist.filter(s => s.symbol !== symbol))
  }, [watchlist, updateWatchlist])

  // ---------------------------------------------------------------------------
  // Save email
  // ---------------------------------------------------------------------------

  const saveEmail = useCallback((email: string) => {
    setDeliveryEmail(email)
    try { localStorage.setItem('stockpulse_email', email) } catch {}
  }, [])

  // ---------------------------------------------------------------------------
  // Get the display report (sample or real)
  // ---------------------------------------------------------------------------

  const displayReport = showSampleData ? SAMPLE_REPORT : currentReport
  const displayReports = showSampleData ? [SAMPLE_REPORT] : reports

  // Find current schedule
  const currentSchedule = scheduleData.find(s => s.id === SCHEDULE_ID)

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <FiLoader className="w-6 h-6 text-accent animate-spin" />
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        {/* ================================================================ */}
        {/* SIDEBAR                                                         */}
        {/* ================================================================ */}
        <aside className="w-60 min-h-screen bg-[hsl(160,30%,5%)] border-r border-border flex flex-col flex-shrink-0">
          {/* Logo */}
          <div className="px-5 py-5 border-b border-border/50">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-accent/20 flex items-center justify-center">
                <IoMdPulse className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h1 className="font-bold text-base text-foreground tracking-tight">StockPulse</h1>
                <p className="text-[10px] text-muted-foreground">Daily Stock Analysis</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            <NavItem
              icon={<RiDashboardLine className="w-4 h-4" />}
              label="Dashboard"
              active={activeScreen === 'dashboard'}
              onClick={() => setActiveScreen('dashboard')}
            />
            <NavItem
              icon={<FiList className="w-4 h-4" />}
              label="Watchlist"
              active={activeScreen === 'watchlist'}
              onClick={() => setActiveScreen('watchlist')}
            />
            <NavItem
              icon={<HiOutlineClock className="w-4 h-4" />}
              label="Report History"
              active={activeScreen === 'history'}
              onClick={() => setActiveScreen('history')}
            />
            <NavItem
              icon={<FiSettings className="w-4 h-4" />}
              label="Settings"
              active={activeScreen === 'settings'}
              onClick={() => setActiveScreen('settings')}
            />
          </nav>

          {/* Schedule status */}
          <div className="px-4 pb-4">
            <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
              <div className="flex items-center gap-2 mb-1.5">
                <div className={`w-2 h-2 rounded-full ${currentSchedule ? (currentSchedule.is_active ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-amber-400') : 'bg-muted-foreground'}`} />
                <span className="text-xs font-medium text-foreground">Schedule</span>
              </div>
              <p className="text-[10px] text-muted-foreground">Daily at 7:00 AM ET</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {currentSchedule ? (currentSchedule.is_active ? 'Active' : 'Paused') : 'Loading...'}
              </p>
            </div>
          </div>

          {/* Agent info */}
          <div className="px-4 pb-4 border-t border-border/50 pt-3">
            <p className="text-[10px] font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Agents</p>
            <div className="space-y-1.5">
              {AGENT_INFO.map(agent => (
                <div key={agent.id} className="flex items-center gap-2">
                  <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/40'}`} />
                  <span className="text-[10px] text-muted-foreground truncate">{agent.name}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* ================================================================ */}
        {/* MAIN CONTENT                                                    */}
        {/* ================================================================ */}
        <main className="flex-1 min-h-screen overflow-auto">
          {/* Top bar */}
          <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-md border-b border-border/50 px-6 py-3 flex items-center justify-between">
            <div>
              <h2 className="font-bold text-lg text-foreground">
                {activeScreen === 'dashboard' && 'Dashboard'}
                {activeScreen === 'watchlist' && 'Watchlist Management'}
                {activeScreen === 'history' && 'Report History'}
                {activeScreen === 'settings' && 'Settings'}
              </h2>
              <p className="text-xs text-muted-foreground">
                {activeScreen === 'dashboard' && 'Your daily stock analysis overview'}
                {activeScreen === 'watchlist' && 'Manage tracked stocks'}
                {activeScreen === 'history' && 'Browse past analysis reports'}
                {activeScreen === 'settings' && 'Configure delivery and scheduling'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <span className="text-xs text-muted-foreground">Sample Data</span>
                <div className="relative">
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={showSampleData}
                    onChange={() => setShowSampleData(!showSampleData)}
                  />
                  <div className={`w-9 h-5 rounded-full transition-colors ${showSampleData ? 'bg-accent' : 'bg-muted'}`} />
                  <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${showSampleData ? 'translate-x-4' : ''}`} />
                </div>
              </label>
            </div>
          </div>

          <div className="p-6">
            {/* ============================================================ */}
            {/* DASHBOARD SCREEN                                             */}
            {/* ============================================================ */}
            {activeScreen === 'dashboard' && (
              <div className="flex gap-6">
                {/* Left: Report panel */}
                <div className="flex-1 min-w-0">
                  {displayReport ? (
                    <div className="space-y-4">
                      {/* Report header */}
                      <div className="bg-card border border-border rounded-xl p-5">
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <HiOutlineDocumentText className="w-5 h-5 text-accent" />
                            <h3 className="font-bold text-foreground">Latest Analysis Report</h3>
                          </div>
                          <span className="text-xs text-muted-foreground font-mono">{formatDate(displayReport.report_timestamp)}</span>
                        </div>
                        {/* Stocks analyzed */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-xs text-muted-foreground">Stocks analyzed:</span>
                          <div className="flex flex-wrap gap-1">
                            {(displayReport.stocks_analyzed || '').split(',').map((s) => s.trim()).filter(Boolean).map(sym => (
                              <span key={sym} className="text-xs font-mono px-2 py-0.5 rounded-md bg-accent/10 text-accent">{sym}</span>
                            ))}
                          </div>
                        </div>
                        {/* Email status */}
                        {displayReport.email_status && (
                          <div className="flex items-center gap-2 text-xs">
                            <HiOutlineMail className="w-3.5 h-3.5 text-accent" />
                            <span className="text-muted-foreground">{displayReport.email_status}</span>
                          </div>
                        )}
                      </div>

                      {/* Report summary */}
                      {displayReport.report_summary && (
                        <div className="bg-card border border-border rounded-xl p-5">
                          <h3 className="font-semibold text-sm text-accent mb-3 flex items-center gap-2">
                            <BsGraphUpArrow className="w-4 h-4" />
                            Report Summary
                          </h3>
                          {renderMarkdown(displayReport.report_summary)}
                        </div>
                      )}

                      {/* Collapsible sections */}
                      <div className="space-y-2">
                        {(['market_overview', 'stock_analyses', 'sentiment_summary', 'risk_alerts', 'opportunities', 'portfolio_recommendations'] as const).map(key => (
                          <ReportSection
                            key={key}
                            sectionKey={key}
                            content={displayReport[key] || ''}
                            expanded={!!expandedSections[key]}
                            onToggle={() => toggleSection(key)}
                          />
                        ))}
                      </div>
                    </div>
                  ) : (
                    /* Empty state */
                    <div className="bg-card border border-border rounded-xl p-12 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-accent/10 flex items-center justify-center mx-auto mb-4">
                        <HiOutlineChartBar className="w-8 h-8 text-accent" />
                      </div>
                      <h3 className="font-bold text-lg text-foreground mb-2">Run Your First Analysis</h3>
                      <p className="text-sm text-muted-foreground mb-6 max-w-md mx-auto">
                        Click "Run Now" to analyze your watchlist stocks. The AI agents will fetch market data,
                        analyze news sentiment, and generate actionable recommendations.
                      </p>
                      <button
                        onClick={handleRunAnalysis}
                        disabled={isAnalyzing}
                        className="inline-flex items-center gap-2 px-6 py-2.5 bg-accent text-accent-foreground rounded-xl font-semibold text-sm hover:bg-accent/90 transition-colors disabled:opacity-50"
                      >
                        {isAnalyzing ? (
                          <><FiLoader className="w-4 h-4 animate-spin" /> Analyzing...</>
                        ) : (
                          <><HiOutlinePlay className="w-4 h-4" /> Run Analysis Now</>
                        )}
                      </button>
                    </div>
                  )}

                  {/* Analysis error */}
                  {analysisError && (
                    <div className="mt-4 bg-red-500/10 border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
                      <HiOutlineExclamation className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-red-400 font-medium">Analysis Error</p>
                        <p className="text-xs text-red-400/80 mt-1">{analysisError}</p>
                        <button onClick={handleRunAnalysis} className="mt-2 text-xs text-red-400 underline hover:no-underline">
                          Retry analysis
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Watchlist quick view */}
                <div className="w-80 flex-shrink-0">
                  <div className="bg-card border border-border rounded-xl p-4 sticky top-20">
                    {/* Run Now button */}
                    <button
                      onClick={handleRunAnalysis}
                      disabled={isAnalyzing}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-accent text-accent-foreground rounded-xl font-semibold text-sm hover:bg-accent/90 transition-all disabled:opacity-50 mb-4"
                    >
                      {isAnalyzing ? (
                        <><FiLoader className="w-4 h-4 animate-spin" /> Analyzing your stocks...</>
                      ) : (
                        <><HiOutlinePlay className="w-4 h-4" /> Run Analysis Now</>
                      )}
                    </button>

                    {/* Analyzing indicator */}
                    {isAnalyzing && (
                      <div className="mb-4 p-3 rounded-xl bg-accent/5 border border-accent/20">
                        <div className="flex items-center gap-2 mb-2">
                          <FiLoader className="w-3.5 h-3.5 text-accent animate-spin" />
                          <span className="text-xs font-semibold text-accent">Analysis in progress</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          Coordinating market data, news sentiment, and synthesis agents...
                        </p>
                        <div className="mt-2 space-y-1">
                          {AGENT_INFO.map(agent => (
                            <div key={agent.id} className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                              <span className="text-[10px] text-muted-foreground">{agent.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Status bar */}
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-semibold text-sm text-foreground">Watchlist</h3>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/10 text-accent font-medium">{watchlist.length} stocks</span>
                    </div>

                    {/* Status info */}
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-3 pb-3 border-b border-border/50">
                      <span>Last run: {lastRunTime ? formatDate(lastRunTime) : 'Never'}</span>
                      <span>Next: 7:00 AM ET</span>
                    </div>

                    {/* Stock cards */}
                    <div className="space-y-2 max-h-[calc(100vh-360px)] overflow-y-auto pr-1">
                      {watchlist.map(stock => (
                        <div key={stock.symbol} className="bg-secondary/30 border border-border/50 rounded-xl p-3 flex items-center justify-between hover:bg-secondary/50 transition-colors">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-bold font-mono text-sm text-foreground">{stock.symbol}</span>
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${sectorColor(stock.sector)}`}>{stock.sector}</span>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-accent/15 text-accent font-medium flex-shrink-0">Tracking</span>
                        </div>
                      ))}
                    </div>

                    <button
                      onClick={() => setActiveScreen('watchlist')}
                      className="w-full mt-3 flex items-center justify-center gap-1.5 py-2 text-xs text-muted-foreground hover:text-accent transition-colors"
                    >
                      Manage Watchlist <HiOutlineArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* WATCHLIST SCREEN                                              */}
            {/* ============================================================ */}
            {activeScreen === 'watchlist' && (
              <div className="max-w-4xl">
                {/* Search bar */}
                <div className="relative mb-6" ref={searchRef}>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        type="text"
                        placeholder="Search stocks by symbol or name..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value)
                          setShowSearchDropdown(true)
                        }}
                        onFocus={() => setShowSearchDropdown(true)}
                        className="w-full bg-card border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent"
                      />
                    </div>
                  </div>

                  {/* Search dropdown */}
                  {showSearchDropdown && searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-lg z-20 overflow-hidden">
                      {searchResults.map(([symbol, info]) => (
                        <button
                          key={symbol}
                          onClick={() => addStock(symbol)}
                          className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-secondary/50 transition-colors border-b border-border/30 last:border-0"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-bold font-mono text-sm text-foreground">{symbol}</span>
                            <span className="text-xs text-muted-foreground">{info.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${sectorColor(info.sector)}`}>{info.sector}</span>
                            <HiOutlinePlus className="w-4 h-4 text-accent" />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {showSearchDropdown && searchQuery.trim().length > 0 && searchResults.length === 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-xl shadow-lg z-20 p-4 text-center">
                      <p className="text-sm text-muted-foreground">No matching stocks found or all matches already in watchlist.</p>
                    </div>
                  )}
                </div>

                {/* Watchlist table */}
                <div className="bg-card border border-border rounded-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-border bg-secondary/30">
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Symbol</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Company</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Sector</th>
                          <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Added</th>
                          <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Remove</th>
                        </tr>
                      </thead>
                      <tbody>
                        {watchlist.map((stock, idx) => (
                          <tr key={stock.symbol} className={`border-b border-border/30 hover:bg-secondary/20 transition-colors ${idx === watchlist.length - 1 ? 'border-b-0' : ''}`}>
                            <td className="px-4 py-3">
                              <span className="font-bold font-mono text-sm text-foreground">{stock.symbol}</span>
                            </td>
                            <td className="px-4 py-3 text-sm text-muted-foreground">{stock.name}</td>
                            <td className="px-4 py-3">
                              <span className={`text-xs px-2 py-0.5 rounded-md ${sectorColor(stock.sector)}`}>{stock.sector}</span>
                            </td>
                            <td className="px-4 py-3 text-xs text-muted-foreground font-mono">{formatShortDate(stock.dateAdded)}</td>
                            <td className="px-4 py-3 text-right">
                              <button
                                onClick={() => removeStock(stock.symbol)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors"
                              >
                                <HiOutlineX className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {watchlist.length === 0 && (
                    <div className="p-8 text-center">
                      <p className="text-sm text-muted-foreground">No stocks in your watchlist. Use the search bar above to add stocks.</p>
                    </div>
                  )}
                </div>

                {/* Popular stocks suggestion */}
                <div className="mt-6">
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Popular Stocks to Add</h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(STOCK_DATABASE)
                      .filter(([sym]) => !watchlist.some(s => s.symbol === sym))
                      .slice(0, 12)
                      .map(([symbol, info]) => (
                        <button
                          key={symbol}
                          onClick={() => addStock(symbol)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-secondary/40 border border-border/50 rounded-xl text-xs hover:bg-secondary/70 hover:border-accent/30 transition-all"
                        >
                          <span className="font-mono font-semibold text-foreground">{symbol}</span>
                          <HiOutlinePlus className="w-3 h-3 text-accent" />
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* HISTORY SCREEN                                                */}
            {/* ============================================================ */}
            {activeScreen === 'history' && (
              <div className="flex gap-6 min-h-[calc(100vh-140px)]">
                {/* Left: report list */}
                <div className="w-72 flex-shrink-0 space-y-2 overflow-y-auto max-h-[calc(100vh-140px)]">
                  {displayReports.length === 0 ? (
                    <div className="bg-card border border-border rounded-xl p-6 text-center">
                      <HiOutlineClock className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No reports yet.</p>
                      <p className="text-xs text-muted-foreground mt-1">Run an analysis from the Dashboard to see reports here.</p>
                    </div>
                  ) : (
                    displayReports.map(report => {
                      const isSelected = selectedHistoryReport?.id === report.id
                      return (
                        <button
                          key={report.id}
                          onClick={() => setSelectedHistoryReport(report)}
                          className={`w-full text-left bg-card border rounded-xl p-3 transition-all ${isSelected ? 'border-accent/50 bg-accent/5 shadow-sm shadow-accent/10' : 'border-border hover:border-border hover:bg-secondary/30'}`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-mono text-muted-foreground">{formatDate(report.date)}</span>
                            <HiOutlineChevronRight className="w-3 h-3 text-muted-foreground" />
                          </div>
                          <p className="text-xs text-foreground line-clamp-2 mb-1.5">
                            {(report.report_summary || 'Analysis report').substring(0, 100)}...
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {(report.stocks_analyzed || '').split(',').map(s => s.trim()).filter(Boolean).slice(0, 4).map(sym => (
                              <span key={sym} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-accent/10 text-accent">{sym}</span>
                            ))}
                            {(report.stocks_analyzed || '').split(',').length > 4 && (
                              <span className="text-[10px] text-muted-foreground">+{(report.stocks_analyzed || '').split(',').length - 4}</span>
                            )}
                          </div>
                        </button>
                      )
                    })
                  )}
                </div>

                {/* Right: report detail */}
                <div className="flex-1 min-w-0">
                  {selectedHistoryReport ? (
                    <div className="space-y-4">
                      <div className="bg-card border border-border rounded-xl p-5">
                        <div className="flex items-center justify-between mb-3">
                          <h3 className="font-bold text-foreground flex items-center gap-2">
                            <HiOutlineEye className="w-5 h-5 text-accent" />
                            Report Detail
                          </h3>
                          <span className="text-xs font-mono text-muted-foreground">{formatDate(selectedHistoryReport.report_timestamp)}</span>
                        </div>
                        {selectedHistoryReport.email_status && (
                          <div className="flex items-center gap-2 text-xs">
                            <HiOutlineMail className="w-3.5 h-3.5 text-accent" />
                            <span className="text-muted-foreground">{selectedHistoryReport.email_status}</span>
                          </div>
                        )}
                      </div>

                      {selectedHistoryReport.report_summary && (
                        <div className="bg-card border border-border rounded-xl p-5">
                          <h4 className="font-semibold text-sm text-accent mb-3">Summary</h4>
                          {renderMarkdown(selectedHistoryReport.report_summary)}
                        </div>
                      )}

                      {(['market_overview', 'stock_analyses', 'sentiment_summary', 'risk_alerts', 'opportunities', 'portfolio_recommendations'] as const).map(key => {
                        const content = selectedHistoryReport[key]
                        if (!content) return null
                        return (
                          <div key={key} className="bg-card border border-border rounded-xl p-5">
                            <h4 className="font-semibold text-sm text-accent mb-3 flex items-center gap-2">
                              <span className="text-accent">{getSectionIcon(key)}</span>
                              {getSectionLabel(key)}
                            </h4>
                            {renderMarkdown(content)}
                          </div>
                        )
                      })}
                    </div>
                  ) : (
                    <div className="bg-card border border-border rounded-xl p-12 text-center h-full flex items-center justify-center">
                      <div>
                        <HiOutlineDocumentText className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                        <p className="text-sm text-muted-foreground">Select a report from the list to view details.</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================ */}
            {/* SETTINGS SCREEN                                               */}
            {/* ============================================================ */}
            {activeScreen === 'settings' && (
              <div className="max-w-2xl space-y-6">
                {/* Delivery email */}
                <div className="bg-card border border-border rounded-xl p-5">
                  <h3 className="font-semibold text-foreground mb-1 flex items-center gap-2">
                    <HiOutlineMail className="w-4 h-4 text-accent" />
                    Delivery Email
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3">Reports will be sent to this email address.</p>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={deliveryEmail}
                      onChange={(e) => saveEmail(e.target.value)}
                      className="flex-1 bg-secondary/30 border border-border rounded-xl px-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent/50 focus:border-accent"
                      placeholder="your@email.com"
                    />
                    <button
                      onClick={() => saveEmail(deliveryEmail)}
                      className="px-4 py-2 bg-accent text-accent-foreground rounded-xl text-sm font-medium hover:bg-accent/90 transition-colors"
                    >
                      Save
                    </button>
                  </div>
                </div>

                {/* Schedule status */}
                <div className="bg-card border border-border rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-foreground flex items-center gap-2">
                        <FiClock className="w-4 h-4 text-accent" />
                        Schedule Configuration
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">Automated daily stock analysis</p>
                    </div>
                    {scheduleLoading && <FiLoader className="w-4 h-4 text-accent animate-spin" />}
                  </div>

                  <div className="space-y-4">
                    {/* Cron display */}
                    <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
                      <div>
                        <p className="text-sm font-medium text-foreground">{cronToHuman('0 7 * * *')}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 font-mono">Cron: 0 7 * * * (America/New_York)</p>
                      </div>
                    </div>

                    {/* Status with toggle */}
                    <div className="flex items-center justify-between p-3 bg-secondary/30 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${currentSchedule?.is_active ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-amber-400'}`} />
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            Status: {currentSchedule ? (currentSchedule.is_active ? 'Active' : 'Paused') : 'Loading...'}
                          </p>
                          {currentSchedule?.next_run_time && (
                            <p className="text-xs text-muted-foreground mt-0.5">Next run: {formatDate(currentSchedule.next_run_time)}</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={toggleScheduleActive}
                        disabled={scheduleToggling || !currentSchedule}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all disabled:opacity-50 ${currentSchedule?.is_active ? 'bg-amber-500/15 text-amber-400 hover:bg-amber-500/25' : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'}`}
                      >
                        {scheduleToggling ? (
                          <FiLoader className="w-3 h-3 animate-spin" />
                        ) : currentSchedule?.is_active ? (
                          <><HiOutlinePause className="w-3 h-3" /> Pause</>
                        ) : (
                          <><HiOutlinePlay className="w-3 h-3" /> Resume</>
                        )}
                      </button>
                    </div>

                    {scheduleMessage && (
                      <div className="flex items-center gap-2 p-3 rounded-xl bg-accent/5 border border-accent/20">
                        <FiCheckCircle className="w-4 h-4 text-accent flex-shrink-0" />
                        <span className="text-xs text-accent">{scheduleMessage}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Default watchlist */}
                <div className="bg-card border border-border rounded-xl p-5">
                  <h3 className="font-semibold text-foreground mb-1 flex items-center gap-2">
                    <RiStockLine className="w-4 h-4 text-accent" />
                    Current Watchlist
                  </h3>
                  <p className="text-xs text-muted-foreground mb-3">Stocks included in daily analysis. Manage from the Watchlist screen.</p>
                  <div className="flex flex-wrap gap-2">
                    {watchlist.map(stock => (
                      <span key={stock.symbol} className="text-xs font-mono px-2.5 py-1 rounded-lg bg-secondary/50 text-foreground border border-border/50">
                        {stock.symbol}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={() => setActiveScreen('watchlist')}
                    className="mt-3 flex items-center gap-1.5 text-xs text-accent hover:underline"
                  >
                    Edit Watchlist <HiOutlineArrowRight className="w-3 h-3" />
                  </button>
                </div>

                {/* Execution logs */}
                <div className="bg-card border border-border rounded-xl p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-foreground flex items-center gap-2">
                        <HiOutlineDocumentText className="w-4 h-4 text-accent" />
                        Recent Execution Logs
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">History of scheduled runs</p>
                    </div>
                    <button
                      onClick={loadLogs}
                      disabled={logsLoading}
                      className="p-1.5 rounded-lg text-muted-foreground hover:text-accent hover:bg-accent/10 transition-colors disabled:opacity-50"
                    >
                      {logsLoading ? <FiLoader className="w-4 h-4 animate-spin" /> : <HiOutlineRefresh className="w-4 h-4" />}
                    </button>
                  </div>

                  {logsLoading ? (
                    <div className="flex items-center justify-center py-8">
                      <FiLoader className="w-5 h-5 text-accent animate-spin" />
                    </div>
                  ) : Array.isArray(executionLogs) && executionLogs.length > 0 ? (
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                      {executionLogs.slice(0, 10).map(log => (
                        <div key={log.id} className="flex items-center justify-between p-3 bg-secondary/20 rounded-xl border border-border/30">
                          <div className="flex items-center gap-2.5">
                            {log.success ? (
                              <FiCheckCircle className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                            ) : (
                              <FiXCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                            )}
                            <div>
                              <p className="text-xs font-medium text-foreground">{log.success ? 'Success' : 'Failed'}</p>
                              <p className="text-[10px] text-muted-foreground font-mono">{formatDate(log.executed_at)}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className="text-[10px] text-muted-foreground">Attempt {log.attempt}/{log.max_attempts}</span>
                            {log.error_message && (
                              <p className="text-[10px] text-red-400 mt-0.5 max-w-[200px] truncate">{log.error_message}</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-6">
                      <p className="text-sm text-muted-foreground">No execution logs found.</p>
                      <p className="text-xs text-muted-foreground mt-1">Logs will appear after scheduled runs.</p>
                    </div>
                  )}
                </div>

                {/* Agent info */}
                <div className="bg-card border border-border rounded-xl p-5">
                  <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                    <FiActivity className="w-4 h-4 text-accent" />
                    AI Agent Pipeline
                  </h3>
                  <div className="space-y-2">
                    {AGENT_INFO.map((agent, idx) => (
                      <div key={agent.id} className="flex items-center gap-3 p-3 bg-secondary/20 rounded-xl border border-border/30">
                        <div className="w-6 h-6 rounded-lg bg-accent/15 flex items-center justify-center flex-shrink-0">
                          <span className="text-[10px] font-bold text-accent">{idx + 1}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-foreground">{agent.name}</p>
                          <p className="text-[10px] text-muted-foreground">{agent.role}</p>
                        </div>
                        <div className={`ml-auto w-2 h-2 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-accent animate-pulse' : 'bg-muted-foreground/30'}`} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </ErrorBoundary>
  )
}
