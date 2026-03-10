import { z } from "zod";
import { insertUserSchema, users, locations } from "./schema";

export const errorSchemas = {
  validation: z.object({ message: z.string() }),
  notFound: z.object({ message: z.string() }),
  unauthorized: z.object({ message: z.string() }),
};

export const api = {
  auth: {
    me: {
      method: "GET" as const,
      path: "/api/auth/me" as const,
      responses: {
        200: z.custom<typeof users.$inferSelect | null>(),
      }
    },
    login: {
      method: "POST" as const,
      path: "/api/auth/login" as const,
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      }
    },
    logout: {
      method: "POST" as const,
      path: "/api/auth/logout" as const,
      responses: {
        200: z.object({ message: z.string() }),
      }
    },
    signup: {
      method: "POST" as const,
      path: "/api/auth/signup" as const,
      input: z.object({ username: z.string(), password: z.string(), role: z.literal("public") }),
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      }
    }
  },
  users: {
    list: {
      method: "GET" as const,
      path: "/api/users" as const,
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      }
    },
    create: {
      method: "POST" as const,
      path: "/api/users" as const,
      input: insertUserSchema,
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
        400: errorSchemas.validation,
      }
    }
  },
  locations: {
    list: {
      method: "GET" as const,
      path: "/api/locations" as const,
      responses: {
        200: z.array(z.custom<typeof locations.$inferSelect>()),
      }
    },
    history: {
      method: "GET" as const,
      path: "/api/locations/history/:driverId" as const,
      responses: {
        200: z.array(z.custom<typeof locations.$inferSelect>()),
      }
    },
    update: {
      method: "POST" as const,
      path: "/api/locations" as const,
      input: z.object({
        lat: z.number(),
        lng: z.number(),
        speed: z.number()
      }),
      responses: {
        201: z.custom<typeof locations.$inferSelect>(),
        400: errorSchemas.validation,
        401: errorSchemas.unauthorized,
      }
    }
  }
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
