import { MongoClient } from "mongodb"

let mongoClient: MongoClient | null = null

/* This function is used to connect to MongoDB and return the client instance.
It checks if a client instance already exists to avoid multiple connections.
If a connection string is provided, it creates a new MongoClient instance and connects to the database.
If no connection string is provided, it throws an error.
*/
export const getMongoClient = async (connStr: string) => {
  if (mongoClient) {
    return mongoClient // Reuse the existing client to avoid multiple connections
  }
  if (!connStr) {
    throw new Error("MongoDB connection string is required.")
  }
  mongoClient = new MongoClient(connStr)
  await mongoClient.connect()
  console.log("Connected to MongoDB...")
  return mongoClient
}

/* This function builds a MongoDB filter object from the provided arguments.
It recursively processes the arguments, handling nested objects and special cases for range-based filters.
*/
export const buildMongoFilter = (args: Record<string, any>, parentKey = ""): Record<string, any> => {
  const filter: Record<string, any> = {}
  Object.entries(args).forEach(([key, value]) => {
    const fullKey = parentKey ? `${parentKey}.${key}` : key
    if (typeof value === "object" && value !== null) {
      // Special handling for range-based filters
      if (value.gte !== undefined || value.lte !== undefined || value.eq !== undefined || value.not !== undefined) {
        filter[fullKey] = {}
        if (value.gte !== undefined) filter[fullKey].$gte = isValidDate(value.gte)
        if (value.lte !== undefined) filter[fullKey].$lte = isValidDate(value.lte)
        if (value.eq !== undefined) filter[fullKey] = isValidDate(value.eq)
      }
      // If the object has nested structure, recursively process it
      else {
        Object.assign(filter, buildMongoFilter(value, fullKey))
      }
    } else {
      // Apply regex filtering for string values
      if (typeof value === "string") {
        filter[fullKey] = { $regex: value, $options: "i" }
      } else {
        filter[fullKey] = value
      }
    }
  })
  return filter
}
const isValidDate = (dateStr: any) => {
  if (typeof dateStr !== 'string') {
    return dateStr
  } else {
    const dateObj = new Date(dateStr)
    return !isNaN(dateObj.getTime()) ? dateObj : dateStr
  }
}