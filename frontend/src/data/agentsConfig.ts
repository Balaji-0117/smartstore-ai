import type { LucideIcon } from "lucide-react";
import {
  Boxes,
  ChartNoAxesCombined,
  TrendingUp,
  Truck,
  Users,
} from "lucide-react";

export type AgentId =
  | "inventory"
  | "forecasting"
  | "procurement"
  | "analytics"
  | "customer_insights";

export interface AgentConfigItem {
  id: AgentId;
  name: string;
  shortLabel: string;
  icon: LucideIcon;
  accentColor: string;
  badgeBg: string;
  description: string;
  responsibilities: string[];
  status: "available" | "coming_soon";
  route: string | null;
  apiEndpoint: string | null;
  examplePrompts: string[];
  toolsUsed: string[];
}

export const AGENTS_CONFIG: AgentConfigItem[] = [
  {
    id: "inventory",
    name: "Inventory Management",
    shortLabel: "Stock & Replenishment",
    icon: Boxes,
    accentColor: "#F45B35",
    badgeBg: "#FFB991",
    description:
      "Tracks live shelf stock, flags low-stock risk, monitors pending purchase orders, and recommends reorder quantities.",
    responsibilities: [
      "Check inventory",
      "Identify low stock",
      "Check incoming stock",
      "Recommend replenishment",
    ],
    status: "available",
    route: "/inventory",
    apiEndpoint: "/api/agents/inventory/chat",
    examplePrompts: [
      "Which products are running low?",
      "How much milk should I order?",
      "Check available stock for Bread and Eggs.",
      "Give me a replenishment report for all products.",
    ],
    toolsUsed: [
      "list_products",
      "check_product_stock",
      "identify_low_stock_products",
      "recommend_product_replenishment",
      "recommend_all_replenishments",
    ],
  },
  {
    id: "forecasting",
    name: "Demand Forecasting",
    shortLabel: "SMA & WMA Projections",
    icon: TrendingUp,
    accentColor: "#321505",
    badgeBg: "#FFB991",
    description:
      "Analyzes historical daily sales in SQLite and predicts upcoming demand using Simple & Weighted Moving Averages.",
    responsibilities: [
      "Analyze historical sales",
      "Predict future demand",
      "Compare forecasting methods",
      "Generate demand reports",
    ],
    status: "available",
    route: "/forecasting",
    apiEndpoint: "/api/agents/forecasting/chat",
    examplePrompts: [
      "Predict milk demand for the next 7 days.",
      "Compare bread demand over the last 30 days.",
      "Forecast rice demand using SMA.",
      "Generate 7-day demand forecasts for all products.",
    ],
    toolsUsed: [
      "list_products_for_forecasting",
      "get_historical_sales",
      "predict_product_demand",
      "predict_all_product_demand",
    ],
  },
  {
    id: "procurement",
    name: "Procurement & Supplier",
    shortLabel: "Suppliers & POs",
    icon: Truck,
    accentColor: "#8A7468",
    badgeBg: "#F8E4D2",
    description:
      "Evaluates supplier performance, recommends optimal vendor splits, and tracks inbound purchase order deliveries.",
    responsibilities: [
      "Analyze suppliers",
      "Recommend suppliers",
      "Generate purchase recommendations",
      "Track purchase orders",
    ],
    status: "coming_soon",
    route: null,
    apiEndpoint: null,
    examplePrompts: [],
    toolsUsed: [],
  },
  {
    id: "analytics",
    name: "Business Analytics",
    shortLabel: "Revenue & Performance",
    icon: ChartNoAxesCombined,
    accentColor: "#8A7468",
    badgeBg: "#F8E4D2",
    description:
      "Monitors store revenue trends, highlights best-selling SKUs, spots slow-moving stock, and prepares owner reports.",
    responsibilities: [
      "Revenue analysis",
      "Product performance",
      "Sales trends",
      "Business reports",
    ],
    status: "coming_soon",
    route: null,
    apiEndpoint: null,
    examplePrompts: [],
    toolsUsed: [],
  },
  {
    id: "customer_insights",
    name: "Customer Insights",
    shortLabel: "Baskets & Preferences",
    icon: Users,
    accentColor: "#8A7468",
    badgeBg: "#F8E4D2",
    description:
      "Identifies recurring product combinations, customer buying patterns, and seasonal category demand shifts.",
    responsibilities: [
      "Understand buying patterns",
      "Analyze customer preferences",
      "Identify frequently purchased products",
      "Generate customer insights",
    ],
    status: "coming_soon",
    route: null,
    apiEndpoint: null,
    examplePrompts: [],
    toolsUsed: [],
  },
];
