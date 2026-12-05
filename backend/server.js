
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// COINGECKO CONFIGURATION
const coingecko = axios.create({
  baseURL: "https://api.coingecko.com/api/v3",
  headers: {
    "x-cg-demo-api-key": process.env.COINGECKO_API_KEY,
  },
  timeout: 20000,
});

// HOME ROUTE
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to KOLAPEX TRADE AI Backend",
    status: "Server is running",
  });
});

// TEST ROUTE
app.get("/test", (req, res) => {
  res.json({
    success: true,
    message: "KOLAPEX TEST ROUTE WORKS",
  });
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    service: "KOLAPEX TRADE AI",
    status: "Online",
    timestamp: new Date().toISOString(),
  });
});

// CRYPTOCURRENCY MARKET PRICES
app.get("/api/markets", async (req, res) => {
  try {
    const response = await coingecko.get("/coins/markets", {
      params: {
        vs_currency: "usd",
        ids: "bitcoin,ethereum,solana",
        price_change_percentage: "24h",
      },
    });

    res.json({
      success: true,
      message: "Market data retrieved successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Market API Error:",
      error.response?.data || error.message
    );

    res.status(500).json({
      success: false,
      message: "Unable to retrieve market data",
    });
  }
});

// GLOBAL MARKET DATA AND BITCOIN DOMINANCE
app.get("/api/global-market", async (req, res) => {
  try {
    const response = await coingecko.get("/global");
    const globalData = response.data.data;

    res.json({
      success: true,
      message: "Global market data retrieved successfully",
      data: {
        totalMarketCap: globalData.total_market_cap.usd,
        totalVolume: globalData.total_volume.usd,
        bitcoinDominance: globalData.market_cap_percentage.btc,
        ethereumDominance: globalData.market_cap_percentage.eth,
        activeCryptocurrencies:
          globalData.active_cryptocurrencies,
        markets: globalData.markets,
        updatedAt: new Date(
          globalData.updated_at * 1000
        ).toISOString(),
      },
    });
  } catch (error) {
    console.error(
      "Global Market API Error:",
      error.response?.data || error.message
    );

    res.status(500).json({
      success: false,
      message: "Unable to retrieve global market data",
    });
  }
});

// BITCOIN HISTORICAL PRICE DATA
app.get("/api/bitcoin-chart", async (req, res) => {
  try {
    const allowedDays = ["1", "7", "30", "90"];

    const requestedDays = String(req.query.days || "1");

    const days = allowedDays.includes(requestedDays)
      ? requestedDays
      : "1";

    const response = await coingecko.get(
      "/coins/bitcoin/market_chart",
      {
        params: {
          vs_currency: "usd",
          days,
        },
      }
    );

    const prices = response.data.prices.map((point) => ({
      time: point[0],
      price: point[1],
    }));

    res.json({
      success: true,
      message: "Bitcoin historical prices retrieved successfully",
      days,
      currency: "USD",
      data: prices,
    });
  } catch (error) {
    console.error(
      "Bitcoin Chart API Error:",
      error.response?.data || error.message
    );

    res.status(500).json({
      success: false,
      message: "Unable to retrieve Bitcoin chart data",
    });
  }
});

// UNKNOWN ROUTES
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// START SERVER
app.listen(PORT, "127.0.0.1", () => {
  console.log("----------------------------------");
  console.log("KOLAPEX TRADE AI BACKEND");
  console.log(`Server running on port ${PORT}`);
  console.log(`http://localhost:${PORT}`);
  console.log("----------------------------------");
});
