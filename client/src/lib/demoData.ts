export type PlanId = "FREE" | "STARTER" | "GROWTH" | "PRO" | "BUSINESS";

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  image: string;
  accent: string;
  status: "In stock" | "Low stock" | "Out of stock" | "Draft" | "Archived";
  sku: string;
};

export type DemoOrder = {
  id: string;
  customer: string;
  item: string;
  amount: number;
  status: "Paid" | "Processing" | "Delivered" | "Cancelled";
  time: string;
  channel: "Storefront" | "WhatsApp" | "Instagram";
};

export const demoProducts: Product[] = [
  { id: "sm-001", name: "Atlas Runner — Onyx", category: "Sneakers", price: 68500, stock: 18, image: "/assets/solemate-sneaker.webp", accent: "#eadfce", status: "In stock", sku: "SM-ATR-ONYX" },
  { id: "sm-002", name: "SoleMate Weekender", category: "Bags", price: 42000, stock: 7, image: "/assets/loom-editorial.jpg", accent: "#dfe9e2", status: "Low stock", sku: "SM-WKD-001" },
  { id: "sm-003", name: "Cloud Court — Bone", category: "Sneakers", price: 61000, stock: 24, image: "/assets/solemate-sneaker.webp", accent: "#efe9e2", status: "In stock", sku: "SM-CLC-BONE" },
  { id: "sm-004", name: "Transit Sock Pack", category: "Accessories", price: 9500, stock: 2, image: "/assets/solemate-sneaker.webp", accent: "#e7e3df", status: "Low stock", sku: "SM-TSP-003" },
];

export const plans: Array<{
  id: PlanId;
  price: string;
  numericPrice: number;
  description: string;
  accent: string;
  features: string[];
  limit: string;
}> = [
  { id: "FREE", price: "₦0", numericPrice: 0, description: "For getting your first storefront moving.", accent: "#f4f1eb", features: ["15 products", "Platform subdomain", "Basic storefront", "Basic order management"], limit: "15 products" },
  { id: "STARTER", price: "₦9,500", numericPrice: 9500, description: "The calm operating system for growing shops.", accent: "#e8efe9", features: ["100 products", "Inventory + orders", "Basic analytics", "More customization"], limit: "100 products" },
  { id: "GROWTH", price: "₦19,500", numericPrice: 19500, description: "More control, more context, more room to sell.", accent: "#e9e2d9", features: ["250 products", "Custom domain", "Advanced analytics", "WhatsApp add-on ready"], limit: "250 products" },
  { id: "PRO", price: "₦39,500", numericPrice: 39500, description: "For teams that want automation without chaos.", accent: "#dfe8e4", features: ["Fair-use products", "Staff management", "Automation", "Priority support"], limit: "Fair use" },
  { id: "BUSINESS", price: "₦85,000", numericPrice: 85000, description: "Multi-location commerce, built for scale.", accent: "#dfe4ea", features: ["Multiple locations", "Advanced permissions", "Higher usage limits", "Priority assistance"], limit: "Custom" },
];

export const initialOrders: DemoOrder[] = [
  { id: "NS-1048", customer: "Adaeze Okafor", item: "Atlas Runner — Onyx", amount: 68500, status: "Paid", time: "12 min ago", channel: "Storefront" },
  { id: "NS-1047", customer: "Femi Adebayo", item: "SoleMate Weekender", amount: 42000, status: "Processing", time: "48 min ago", channel: "WhatsApp" },
  { id: "NS-1046", customer: "Tomiwa Bello", item: "Cloud Court — Bone", amount: 61000, status: "Delivered", time: "Yesterday", channel: "Instagram" },
  { id: "NS-1045", customer: "Chioma Nwosu", item: "Transit Sock Pack", amount: 9500, status: "Delivered", time: "Yesterday", channel: "Storefront" },
];

export const formatNaira = (value: number) => `₦${value.toLocaleString("en-NG")}`;

export function readPlan(): PlanId {
  if (typeof window === "undefined") return "GROWTH";
  return (localStorage.getItem("naijashop-plan") as PlanId) || "GROWTH";
}

export function savePlan(plan: PlanId) {
  localStorage.setItem("naijashop-plan", plan);
  window.dispatchEvent(new Event("naijashop-state"));
}

export function readOrders(): DemoOrder[] {
  if (typeof window === "undefined") return initialOrders;
  try {
    const stored = localStorage.getItem("naijashop-orders");
    return stored ? JSON.parse(stored) : initialOrders;
  } catch {
    return initialOrders;
  }
}

export function saveOrders(orders: DemoOrder[]) {
  localStorage.setItem("naijashop-orders", JSON.stringify(orders));
  window.dispatchEvent(new Event("naijashop-state"));
}

export function addDemoOrder(customer = "New storefront customer", product = demoProducts[0]) {
  const order: DemoOrder = {
    id: `NS-${1050 + readOrders().length}`,
    customer,
    item: product.name,
    amount: product.price,
    status: "Paid",
    time: "Just now",
    channel: "Storefront",
  };
  saveOrders([order, ...readOrders()]);
  return order;
}

export const assistantReplies: Record<string, string> = {
  revenue: "You’ve recorded ₦1,181,000 in revenue this month. That’s up 18.4% from the same period last month.",
  low: "Two products need attention: Transit Sock Pack (2 left) and SoleMate Weekender (7 left). I can draft a restock list, but I won’t change inventory without your confirmation.",
  best: "Atlas Runner — Onyx is leading with 34 units sold, followed by Cloud Court — Bone with 21 units.",
  delivery: "3 orders are still in motion: NS-1048 is paid, NS-1047 is processing, and one delivery handover is waiting for a rider.",
};

export function askAssistant(question: string) {
  const q = question.toLowerCase();
  if (q.includes("low") || q.includes("stock")) return assistantReplies.low;
  if (q.includes("best") || q.includes("selling")) return assistantReplies.best;
  if (q.includes("deliver") || q.includes("order")) return assistantReplies.delivery;
  if (q.includes("sell") || q.includes("revenue") || q.includes("today")) return assistantReplies.revenue;
  return "I’m looking at SoleMate’s products, orders and policies. Try asking about today’s sales, low stock, best-selling products or undelivered orders.";
}

export type Industry = {
  id: string;
  name: string;
  group: "Commerce" | "Food & hospitality" | "Services" | "Property & mobility" | "Creative & professional";
  subcategories: string[];
  modules: string[];
};

export { businessIndustries as industries, industryTemplates } from "./templateCatalog";
import { businessIndustries as industries } from "./templateCatalog";

export function getIndustry(id: string | null | undefined) {
  return industries.find(industry => industry.id === id) || industries[0];
}

export function readIndustry() {
  if (typeof window === "undefined") return "footwear";
  return localStorage.getItem("naijashop-industry") || "footwear";
}

export function saveIndustry(id: string) {
  localStorage.setItem("naijashop-industry", id);
  window.dispatchEvent(new Event("naijashop-state"));
}

export function saveTemplate(id: string) {
  localStorage.setItem("naijashop-template", id);
  window.dispatchEvent(new Event("naijashop-state"));
}

export function readTemplate() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("naijashop-template");
}
