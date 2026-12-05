
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, BarChart3, Bell,
  Bitcoin, BrainCircuit, ChevronDown, CircleDollarSign,
  Clock3, Globe2, LayoutDashboard, Menu, Newspaper,
  RefreshCw, Search, Settings, ShieldCheck, Star,
  TrendingUp, Wallet, X, Zap
} from "lucide-react";

import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from "recharts";

import "./App.css";

const API = "http://127.0.0.1:5000";

const navigation = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "markets", label: "Markets", icon: BarChart3 },
  { id: "analysis", label: "AI Analysis", icon: BrainCircuit },
  { id: "signals", label: "Market Signals", icon: Activity },
  { id: "watchlist", label: "Watchlist", icon: Star },
  { id: "news", label: "Market News", icon: Newspaper },
  { id: "settings", label: "Settings", icon: Settings }
];

const periods = [
  { label: "24H", days: 1 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 }
];

const money = (value) => {
  if (value === null || value === undefined || value === "") return "—";
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: number < 1 ? 6 : 2
  }).format(number);
};

const compactMoney = (value) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2
  }).format(Number(value));
};

const numberFormat = (value) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2
  }).format(Number(value));
};

const percentage = (value) => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  return `${Number(value) > 0 ? "+" : ""}${Number(value).toFixed(2)}%`;
};

function normalizeMarkets(response) {
  const source = response?.data ?? response;
  const list = Array.isArray(source)
    ? source
    : source?.markets ?? source?.coins ?? source?.data ?? [];

  return Array.isArray(list) ? list : [];
}

function normalizeChart(response) {
  const source = response?.data ?? response;
  const prices = Array.isArray(source)
    ? source
    : source?.prices ?? source?.data?.prices ?? source?.chart ?? [];

  if (!Array.isArray(prices)) return [];

  return prices.map((point) => {
    const timestamp = Array.isArray(point)
      ? point[0]
      : point.time ?? point.timestamp ?? point.date;

    const price = Array.isArray(point)
      ? point[1]
      : point.price ?? point.value;

    let time = timestamp;

    if (typeof time === "number") {
      if (time < 100000000000) time *= 1000;
      time = new Date(time).toISOString();
    }

    return {
      time,
      price: Number(price),
      label: time
        ? new Date(time).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric"
          })
        : ""
    };
  }).filter((point) => Number.isFinite(point.price));
}

function App() {
  const [page, setPage] = useState("overview");
  const [markets, setMarkets] = useState([]);
  const [globalData, setGlobalData] = useState(null);
  const [chart, setChart] = useState([]);
  const [period, setPeriod] = useState(1);
  const [search, setSearch] = useState("");
  const [watchlist, setWatchlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("kolapex-watchlist")) || ["bitcoin", "ethereum"];
    } catch {
      return ["bitcoin", "ethereum"];
    }
  });
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const [settings, setSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("kolapex-settings")) || {
        compactNumbers: true,
        autoRefresh: true
      };
    } catch {
      return { compactNumbers: true, autoRefresh: true };
    }
  });

  const fetchMarkets = async () => {
    const response = await fetch(`${API}/api/markets`);
    if (!response.ok) throw new Error("Could not retrieve market data.");
    const result = await response.json();
    setMarkets(normalizeMarkets(result));
  };

  const fetchGlobal = async () => {
    const response = await fetch(`${API}/api/global-market`);
    if (!response.ok) throw new Error("Global market data unavailable.");
    const result = await response.json();
    setGlobalData(result?.data ?? result);
  };

  const fetchChart = async (days = period) => {
    setChartLoading(true);
    try {
      const response = await fetch(`${API}/api/bitcoin-chart?days=${days}`);
      if (!response.ok) throw new Error("Chart data unavailable.");
      const result = await response.json();
      setChart(normalizeChart(result));
    } catch {
      setChart([]);
    } finally {
      setChartLoading(false);
    }
  };

  const refreshDashboard = async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([fetchMarkets(), fetchGlobal()]);
      await fetchChart(period);
      setLastUpdated(new Date());
    } catch (err) {
      setError(err.message || "Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshDashboard();
  }, []);

  useEffect(() => {
    fetchChart(period);
  }, [period]);

  useEffect(() => {
    if (!settings.autoRefresh) return;

    const timer = setInterval(async () => {
      try {
        await Promise.all([fetchMarkets(), fetchGlobal()]);
        setLastUpdated(new Date());
      } catch {
        // Keep the last successfully retrieved data.
      }
    }, 60000);

    return () => clearInterval(timer);
  }, [settings.autoRefresh]);

  useEffect(() => {
    localStorage.setItem("kolapex-watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    localStorage.setItem("kolapex-settings", JSON.stringify(settings));
  }, [settings]);

  const filteredMarkets = useMemo(() => {
    return markets.filter((coin) => {
      const name = String(coin.name ?? "").toLowerCase();
      const symbol = String(coin.symbol ?? "").toLowerCase();
      const query = search.toLowerCase();

      return name.includes(query) || symbol.includes(query);
    });
  }, [markets, search]);

  const watchedMarkets = markets.filter((coin) =>
    watchlist.includes(String(coin.id ?? coin.symbol).toLowerCase())
  );

  const toggleWatchlist = (coin) => {
    const id = String(coin.id ?? coin.symbol).toLowerCase();

    setWatchlist((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    );
  };

  const formatValue = (value) =>
    settings.compactNumbers ? compactMoney(value) : money(value);

  const bitcoinDominance = globalData?.bitcoinDominance;
  const ethereumDominance = globalData?.ethereumDominance;
  const marketCap = globalData?.totalMarketCap;
  const volume = globalData?.totalVolume;

  const changeOf = (coin) =>
    coin.price_change_percentage_24h ??
    coin.price_change_percentage_24h_in_currency ??
    coin.change24h ??
    null;

  const priceOf = (coin) =>
    coin.current_price ?? coin.price ?? null;

  const marketCapOf = (coin) =>
    coin.market_cap ?? coin.marketCap ?? null;

  const volumeOf = (coin) =>
    coin.total_volume ?? coin.volume ?? null;

  const pageTitle = navigation.find((item) => item.id === page)?.label || "Overview";

  function MarketTable({ data, showSearch = false }) {
    return (
      <section className="panel market-table-panel">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">MARKET DIRECTORY</span>
            <h2>Cryptocurrency Markets</h2>
            <p>Market prices and 24-hour performance</p>
          </div>

          {showSearch && (
            <div className="search-field">
              <Search size={16} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assets..."
              />
            </div>
          )}
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Asset</th>
                <th>Price</th>
                <th>24H Change</th>
                <th>Market Cap</th>
                <th>24H Volume</th>
                <th>Watchlist</th>
              </tr>
            </thead>

            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan="6" className="empty-table">
                    {loading ? "Loading market data..." : "No market data available."}
                  </td>
                </tr>
              ) : data.map((coin, index) => {
                const change = changeOf(coin);
                const positive = Number(change) >= 0;
                const id = String(coin.id ?? coin.symbol).toLowerCase();
                const saved = watchlist.includes(id);

                return (
                  <tr key={coin.id ?? coin.symbol ?? index}>
                    <td>
                      <div className="asset-cell">
                        <div className="coin-icon">
                          {(coin.symbol || coin.name || "?").slice(0, 1).toUpperCase()}
                        </div>
                        <div>
                          <strong>{coin.name || "Unknown asset"}</strong>
                          <span>{String(coin.symbol || "").toUpperCase()}</span>
                        </div>
                      </div>
                    </td>
                    <td className="price-cell">{money(priceOf(coin))}</td>
                    <td>
                      <span className={positive ? "change positive" : "change negative"}>
                        {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        {percentage(change)}
                      </span>
                    </td>
                    <td>{formatValue(marketCapOf(coin))}</td>
                    <td>{formatValue(volumeOf(coin))}</td>
                    <td>
                      <button
                        className={`star-button ${saved ? "saved" : ""}`}
                        onClick={() => toggleWatchlist(coin)}
                        aria-label="Toggle watchlist"
                      >
                        <Star size={17} fill={saved ? "currentColor" : "none"} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  function MarketChart() {
    return (
      <section className="panel chart-panel">
        <div className="panel-heading chart-heading">
          <div>
            <span className="eyebrow">BITCOIN PRICE HISTORY</span>
            <h2>Market Movement</h2>
            <p>Historical Bitcoin price in USD</p>
          </div>

          <div className="period-tabs">
            {periods.map((item) => (
              <button
                key={item.days}
                className={period === item.days ? "selected" : ""}
                onClick={() => setPeriod(item.days)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="chart-summary">
          <div>
            <span>Latest chart price</span>
            <strong>
              {chart.length ? money(chart[chart.length - 1].price) : "—"}
            </strong>
          </div>
          <span className="live-indicator">
            <i /> Historical data
          </span>
        </div>

        <div className="chart-area">
          {chartLoading ? (
            <div className="chart-empty">Loading chart data...</div>
          ) : chart.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chart}>
                <defs>
                  <linearGradient id="marketFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#171717" stopOpacity={0.16} />
                    <stop offset="95%" stopColor="#171717" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#eeeeee" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#888", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={35}
                />
                <YAxis
                  orientation="right"
                  tick={{ fill: "#888", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value) => `$${Number(value).toLocaleString()}`}
                  domain={["auto", "auto"]}
                  width={85}
                />
                <Tooltip
                  contentStyle={{
                    border: "1px solid #e8e8e8",
                    borderRadius: "9px",
                    fontSize: "12px"
                  }}
                  formatter={(value) => [money(value), "BTC Price"]}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke="#171717"
                  strokeWidth={2.5}
                  fill="url(#marketFill)"
                  activeDot={{ r: 5, fill: "#171717" }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="chart-empty">
              <Activity size={25} />
              <strong>Chart data unavailable</strong>
              <span>Check the backend Bitcoin chart endpoint.</span>
            </div>
          )}
        </div>
      </section>
    );
  }

  function Overview() {
    return (
      <>
        <div className="welcome-block">
          <div>
            <span className="eyebrow">GLOBAL MARKET OVERVIEW</span>
            <h1>Market Overview</h1>
            <p>Monitor digital asset markets, market movement and global performance in one place.</p>
          </div>

          <button className="black-button" onClick={refreshDashboard} disabled={loading}>
            <RefreshCw size={15} className={loading ? "spin" : ""} />
            {loading ? "Refreshing..." : "Refresh data"}
          </button>
        </div>

        {error && (
          <div className="error-banner">
            <Activity size={17} />
            {error} Make sure your backend is running on port 5000.
          </div>
        )}

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-top">
              <span>Total Market Capitalization</span>
              <Globe2 size={19} />
            </div>
            <h2>{formatValue(marketCap)}</h2>
            <p>Global crypto market</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>24H Trading Volume</span>
              <BarChart3 size={19} />
            </div>
            <h2>{formatValue(volume)}</h2>
            <p>Reported global volume</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Bitcoin Dominance</span>
              <Bitcoin size={19} />
            </div>
            <h2>{bitcoinDominance == null ? "—" : `${Number(bitcoinDominance).toFixed(2)}%`}</h2>
            <p>Bitcoin share of market cap</p>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <span>Ethereum Dominance</span>
              <CircleDollarSign size={19} />
            </div>
            <h2>{ethereumDominance == null ? "—" : `${Number(ethereumDominance).toFixed(2)}%`}</h2>
            <p>Ethereum share of market cap</p>
          </div>
        </div>

        <MarketChart />

        <MarketTable data={markets.slice(0, 10)} />

        <div className="bottom-grid">
          <div className="info-panel">
            <div className="info-icon"><ShieldCheck size={20} /></div>
            <div>
              <h3>Public market workspace</h3>
              <p>Explore the dashboard without signing in. Account features can be added separately.</p>
            </div>
          </div>

          <div className="info-panel">
            <div className="info-icon"><Clock3 size={20} /></div>
            <div>
              <h3>Data refresh</h3>
              <p>{lastUpdated ? `Last updated ${lastUpdated.toLocaleTimeString()}` : "Waiting for market data."}</p>
            </div>
          </div>
        </div>
      </>
    );
  }

  function Analysis() {
    const gainers = markets.filter((coin) => Number(changeOf(coin)) > 0).length;
    const losers = markets.filter((coin) => Number(changeOf(coin)) < 0).length;

    return (
      <>
        <div className="welcome-block">
          <div>
            <span className="eyebrow">MARKET INTELLIGENCE</span>
            <h1>Market Analysis</h1>
            <p>Observations calculated from the available market data.</p>
          </div>
        </div>

        <div className="analysis-grid">
          <div className="analysis-card">
            <span className="analysis-icon"><TrendingUp /></span>
            <h3>Positive movers</h3>
            <strong>{gainers}</strong>
            <p>Assets with a positive reported 24-hour change in the loaded market list.</p>
          </div>
          <div className="analysis-card">
            <span className="analysis-icon"><ArrowDownRight /></span>
            <h3>Negative movers</h3>
            <strong>{losers}</strong>
            <p>Assets with a negative reported 24-hour change in the loaded market list.</p>
          </div>
          <div className="analysis-card">
            <span className="analysis-icon"><Bitcoin /></span>
            <h3>Bitcoin dominance</h3>
            <strong>{bitcoinDominance == null ? "—" : `${Number(bitcoinDominance).toFixed(2)}%`}</strong>
            <p>Bitcoin's reported share of total cryptocurrency market capitalization.</p>
          </div>
          <div className="analysis-card">
            <span className="analysis-icon"><CircleDollarSign /></span>
            <h3>Ethereum dominance</h3>
            <strong>{ethereumDominance == null ? "—" : `${Number(ethereumDominance).toFixed(2)}%`}</strong>
            <p>Ethereum's reported share of total cryptocurrency market capitalization.</p>
          </div>
        </div>

        <div className="panel">
          <span className="eyebrow">ANALYSIS NOTE</span>
          <h2>Understanding market conditions</h2>
          <p className="body-copy">
            Market movements can change quickly. Review price history, trading volume,
            market capitalization and broader market conditions together. These statistics
            are informational observations, not predictions or instructions to trade.
          </p>
        </div>
      </>
    );
  }

  function Signals() {
    return (
      <>
        <div className="welcome-block">
          <div>
            <span className="eyebrow">MARKET MONITORING</span>
            <h1>Market Signals</h1>
            <p>Simple educational momentum observations based on reported 24-hour changes.</p>
          </div>
        </div>

        <div className="panel">
          <div className="panel-heading">
            <div>
              <h2>Asset momentum overview</h2>
              <p>These labels describe recent movement only. They are not buy or sell recommendations.</p>
            </div>
          </div>

          <div className="signal-list">
            {markets.map((coin, index) => {
              const change = Number(changeOf(coin));
              const valid = Number.isFinite(change);
              const label = !valid ? "Unavailable" : change > 0 ? "Positive movement" : change < 0 ? "Negative movement" : "Little change";

              return (
                <div className="signal-row" key={coin.id ?? index}>
                  <div className="asset-cell">
                    <div className="coin-icon">{String(coin.symbol || "?").slice(0, 1).toUpperCase()}</div>
                    <div>
                      <strong>{coin.name}</strong>
                      <span>{String(coin.symbol || "").toUpperCase()}</span>
                    </div>
                  </div>
                  <span className={valid && change > 0 ? "change positive" : valid && change < 0 ? "change negative" : "signal-neutral"}>
                    {label}
                  </span>
                  <strong>{percentage(valid ? change : null)}</strong>
                </div>
              );
            })}
          </div>
        </div>
      </>
    );
  }

  function Watchlist() {
    return (
      <>
        <div className="welcome-block">
          <div>
            <span className="eyebrow">SAVED ASSETS</span>
            <h1>Your Watchlist</h1>
            <p>Keep track of the assets you want to monitor.</p>
          </div>
        </div>

        <MarketTable data={watchedMarkets} />
      </>
    );
  }

  function News() {
    return (
      <>
        <div className="welcome-block">
          <div>
            <span className="eyebrow">MARKET INFORMATION</span>
            <h1>Market News</h1>
            <p>News headlines will appear here when a news provider is connected.</p>
          </div>
        </div>
        <div className="panel empty-news">
          <Newspaper size={32} />
          <h2>News provider not connected</h2>
          <p>This section is ready for a verified cryptocurrency news API. No headlines are fabricated.</p>
        </div>
      </>
    );
  }

  function SettingsPage() {
    return (
      <>
        <div className="welcome-block">
          <div>
            <span className="eyebrow">WORKSPACE PREFERENCES</span>
            <h1>Settings</h1>
            <p>Control your dashboard display and refresh preferences.</p>
          </div>
        </div>

        <div className="panel settings-panel">
          <div className="setting-row">
            <div>
              <h3>Automatic market refresh</h3>
              <p>Refresh market information every 60 seconds.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoRefresh}
              onChange={(e) => setSettings({ ...settings, autoRefresh: e.target.checked })}
            />
          </div>

          <div className="setting-row">
            <div>
              <h3>Compact currency values</h3>
              <p>Display large values in a shorter format.</p>
            </div>
            <input
              type="checkbox"
              checked={settings.compactNumbers}
              onChange={(e) => setSettings({ ...settings, compactNumbers: e.target.checked })}
            />
          </div>

          <div className="setting-row">
            <div>
              <h3>Dashboard access</h3>
              <p>The market dashboard is publicly accessible.</p>
            </div>
            <span className="public-label"><ShieldCheck size={15} /> Public</span>
          </div>
        </div>
      </>
    );
  }

  const renderPage = () => {
    switch (page) {
      case "markets":
        return (
          <>
            <div className="welcome-block">
              <div>
                <span className="eyebrow">DIGITAL ASSET DIRECTORY</span>
                <h1>Cryptocurrency Markets</h1>
                <p>Explore available cryptocurrency market data.</p>
              </div>
            </div>
            <MarketTable data={filteredMarkets} showSearch />
          </>
        );
      case "analysis": return <Analysis />;
      case "signals": return <Signals />;
      case "watchlist": return <Watchlist />;
      case "news": return <News />;
      case "settings": return <SettingsPage />;
      default: return <Overview />;
    }
  };

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div className="mobile-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">K</div>
          <div>
            <strong>KOLAPEX</strong>
            <span>TRADE AI</span>
          </div>
          <button className="close-sidebar" onClick={() => setSidebarOpen(false)}>
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-caption">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={page === item.id ? "nav-link active" : "nav-link"}
                onClick={() => {
                  setPage(item.id);
                  setSidebarOpen(false);
                  setSearch("");
                }}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {page === item.id && <span className="nav-active-dot" />}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-security">
            <ShieldCheck size={18} />
            <div>
              <strong>Public Dashboard</strong>
              <span>Open market access</span>
            </div>
          </div>
          <div className="sidebar-version">KOLAPEX TRADE AI <span>v1.0</span></div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-button" onClick={() => setSidebarOpen(true)}>
              <Menu size={21} />
            </button>
            <div>
              <span className="topbar-small">Workspace /</span>
              <strong>{pageTitle}</strong>
            </div>
          </div>

          <div className="topbar-right">
            <div className="connection-status">
              <span className={error ? "connection-dot offline" : "connection-dot"} />
              {error ? "Disconnected" : "Market connection"}
            </div>

            <div className="notification-wrap">
              <button
                className="icon-button"
                onClick={() => setNotificationsOpen(!notificationsOpen)}
              >
                <Bell size={18} />
              </button>

              {notificationsOpen && (
                <div className="notification-dropdown">
                  <strong>Notifications</strong>
                  <p>No new notifications.</p>
                  <span>Your dashboard is ready to monitor market data.</span>
                </div>
              )}
            </div>

            <div className="profile">
              <div className="profile-avatar">K</div>
              <div className="profile-details">
                <strong>Workspace</strong>
                <span>Public access</span>
              </div>
              <ChevronDown size={15} />
            </div>
          </div>
        </header>

        <div className="page-content">
          {renderPage()}
        </div>

        <footer className="footer">
          <span>© 2026 KOLAPEX TRADE AI</span>
          <span>Market information for educational purposes</span>
        </footer>
      </main>
    </div>
  );
}

export default App;