import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";

// Simple middleware to check auth based on session
const requireAuth = (req: any, res: any, next: any) => {
  if (req.session && req.session.userId) {
    next();
  } else {
    res.status(401).json({ message: "Unauthorized" });
  }
};

const requireAdmin = async (req: any, res: any, next: any) => {
  if (req.session && req.session.userId) {
    const user = await storage.getUser(req.session.userId);
    if (user && user.role === 'admin') {
      next();
      return;
    }
  }
  res.status(401).json({ message: "Unauthorized: Admin access required" });
};

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  // Auth routes
  app.get(api.auth.me.path, async (req: any, res) => {
    if (req.session && req.session.userId) {
      const user = await storage.getUser(req.session.userId);
      res.status(200).json(user || null);
    } else {
      res.status(200).json(null);
    }
  });

  app.post(api.auth.login.path, async (req: any, res) => {
    try {
      const { username, password } = api.auth.login.input.parse(req.body);
      const user = await storage.getUserByUsername(username);
      
      // In a real app we would use bcrypt here
      if (!user || user.password !== password) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      req.session.userId = user.id;
      req.session.role = user.role;
      
      res.status(200).json(user);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: error.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  app.post(api.auth.logout.path, (req: any, res) => {
    req.session.destroy((err: any) => {
      if (err) {
        res.status(500).json({ message: "Could not log out" });
      } else {
        res.status(200).json({ message: "Logged out successfully" });
      }
    });
  });

  app.post("/api/auth/signup", async (req: any, res) => {
    try {
      const { username, password, role } = z.object({
        username: z.string(),
        password: z.string(),
        role: z.enum(["public"])
      }).parse(req.body);

      const existingUser = await storage.getUserByUsername(username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const user = await storage.createUser({
        username,
        password,
        role,
        driverType: null
      });

      req.session.userId = user.id;
      req.session.role = user.role;

      res.status(201).json({ ...user, password: "" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: error.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // User routes
  app.get(api.users.list.path, async (req, res) => {
    const users = await storage.getUsers();
    // Don't send passwords to frontend
    res.status(200).json(users.map(u => ({ ...u, password: "" })));
  });

  app.post(api.users.create.path, requireAdmin, async (req: any, res) => {
    try {
      const input = api.users.create.input.parse(req.body);
      const existingUser = await storage.getUserByUsername(input.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }
      
      const user = await storage.createUser(input);
      res.status(201).json({ ...user, password: "" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: error.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Location routes
  app.get(api.locations.list.path, async (req, res) => {
    const locations = await storage.getLocations();
    // Group by driver to return only the latest location per driver
    const latestLocations = new Map<number, any>();
    locations.forEach(loc => {
      latestLocations.set(loc.driverId, loc);
    });
    
    res.status(200).json(Array.from(latestLocations.values()));
  });

  app.get(api.locations.history.path, async (req, res) => {
    const driverId = Number(req.params.driverId);
    if (isNaN(driverId)) {
      return res.status(400).json({ message: "Invalid driver ID" });
    }
    const history = await storage.getLocationHistory(driverId);
    res.status(200).json(history);
  });

  app.post(api.locations.update.path, requireAuth, async (req: any, res) => {
    try {
      if (req.session.role !== 'driver') {
        return res.status(401).json({ message: "Only drivers can update locations" });
      }
      
      const input = api.locations.update.input.parse(req.body);
      const location = await storage.addLocation({
        driverId: req.session.userId,
        lat: input.lat,
        lng: input.lng,
        speed: input.speed
      });
      
      res.status(201).json(location);
    } catch (error) {
      if (error instanceof z.ZodError) {
        res.status(400).json({ message: error.errors[0].message });
      } else {
        res.status(500).json({ message: "Internal server error" });
      }
    }
  });

  // Seed data on startup
  seedDatabase().catch(console.error);

  return httpServer;
}

async function seedDatabase() {
  try {
    const users = await storage.getUsers();
    if (users.length === 0) {
      // Create admin user
      await storage.createUser({
        username: "admin",
        password: "password123",
        role: "admin",
        driverType: null
      });

      // Create a test driver
      const driver = await storage.createUser({
        username: "driver1",
        password: "password123",
        role: "driver",
        driverType: "truck"
      });
      
      // Create public user
      await storage.createUser({
        username: "public1",
        password: "password123",
        role: "public",
        driverType: null
      });

      // Add some initial location data for the driver
      // Central location (e.g., somewhere in a city)
      const baseLat = 40.7128;
      const baseLng = -74.0060;
      
      await storage.addLocation({
        driverId: driver.id,
        lat: baseLat,
        lng: baseLng,
        speed: 45.5
      });
      
      console.log("Database seeded successfully!");
    }
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}
