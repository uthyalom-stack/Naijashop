import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { registerLocalAuthRoutes } from "./localAuth";
import { publicPlatformScript } from "./publicConfig";
import { registerPaystackWebhook } from "../payments/paystackWebhook";
import { registerWhatsAppWebhook } from "../communications/whatsappWebhook";
import { registerStorefrontSeoRoutes } from "../storefrontSeo";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import { validateRuntimeEnvironment } from "./env";

async function startServer() {
  validateRuntimeEnvironment();
  const app = express();
  app.set("trust proxy", 1);
  const server = createServer(app);
  registerPaystackWebhook(app);
  registerWhatsAppWebhook(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  app.get("/api/health", (_req, res) => res.json({ status: "ok" }));
  app.get("/manus-routes.json", (_req, res) => {
    const publicDir = process.env.NODE_ENV === "development" ? "client/public" : "dist/public";
    res.sendFile(path.resolve(process.cwd(), publicDir, "manus-routes.json"));
  });
  app.get("/api/platform/config.js", (_req, res) => {
    res.set("Cache-Control", "no-store").type("application/javascript").send(publicPlatformScript());
  });
  registerLocalAuthRoutes(app);
  registerOAuthRoutes(app);
  registerStorefrontSeoRoutes(app);
  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const port = Number(process.env.PORT || "3000");
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
  server.on("error", error => { console.error("Server failed:", error.message); process.exit(1); });
  server.listen(port, "0.0.0.0", () => console.log(`Server listening on port ${port}`));
}

startServer().catch(error => { console.error(error); process.exit(1); });
