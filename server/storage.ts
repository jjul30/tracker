import { users, locations, type User, type InsertUser, type Location, type InsertLocation } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  
  // Locations
  getLocations(): Promise<Location[]>;
  getLocationHistory(driverId: number): Promise<Location[]>;
  addLocation(location: InsertLocation): Promise<Location>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getLocations(): Promise<Location[]> {
    // Get latest location for each driver
    // This is a simplified version, in a real app you'd want a more complex query or separate table for latest locations
    return await db.select().from(locations);
  }

  async getLocationHistory(driverId: number): Promise<Location[]> {
    return await db.select().from(locations).where(eq(locations.driverId, driverId));
  }

  async addLocation(location: InsertLocation): Promise<Location> {
    const [newLocation] = await db.insert(locations).values(location).returning();
    return newLocation;
  }
}

export const storage = new DatabaseStorage();
