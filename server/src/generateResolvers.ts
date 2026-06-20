import { Collection, Db, MongoClient } from "mongodb"
import { parseResolveInfo, ResolveTree } from 'graphql-parse-resolve-info'
import { GraphQLResolveInfo } from 'graphql'
import { IResolvers } from '@graphql-tools/utils'
import { GraphQLSchema } from 'graphql'
import { buildMongoFilter } from "./mongoOperations"
import { BaseContext } from "@apollo/server"

let mongoClient: MongoClient | null = null

export interface MyContext extends BaseContext {
  db?: Db
}

// Function to dynamically generate Query resolvers based on the schema

export const generateDynamicQueryResolvers = (schema: GraphQLSchema): IResolvers<any, MyContext> => {
  const queryType = schema.getQueryType()
  if (!queryType) {
    console.warn("No Query type found in the provided schema.")
    return {}
  }

  const queryFields = queryType.getFields()
  const dynamicResolvers: Record<string, any> = {}

  for (const fieldName in queryFields) {
    dynamicResolvers[fieldName] = async (
      parent: any,
      args: any,
      context: MyContext,
      info: GraphQLResolveInfo
    ) => {
      console.log(`Handling query: ${fieldName} with args:`, args)
      const returnType = info.returnType.toString().replace(/[[\]!]/g, "")
      const typeExists = Boolean(info.schema.getTypeMap()[returnType])
      console.log("Return Type:", returnType)
      console.log("Type Exists:", typeExists)

      if (!typeExists) {
        console.error(`Type '${returnType}' not found in schema type map.`)
        return []
      }

      // Dynamically determine the collection name (e.g., lowercase field name)
      const collectionName = fieldName.toLowerCase()
      // List all collections in the database
      const collections = await context.db?.listCollections().toArray();
      const collectionNames = collections?.map(col => col.name);
      if (!collectionNames?.includes(collectionName)) {
        const errorMessage = `MongoDB collection '${collectionName}' not found.`;
        console.log(errorMessage);
        throw new Error(errorMessage);
      }
      const collection = context.db?.collection(collectionName) as Collection<Document>

      const resolveInfo = parseResolveInfo(info) as ResolveTree | undefined
      if (!resolveInfo) return []

      // Assuming the return type of the query field corresponds to the data structure
      const requestedFields = resolveInfo.fieldsByTypeName[returnType]
      console.log("requestedFields:", requestedFields)
      const projection = Object.keys(requestedFields).reduce(
        (proj: Record<string, number>, key) => {
          proj[key] = 1
          return proj
        },
        { _id: 0 } as Record<string, number>
      )

      const filter = buildMongoFilter(args)

      try {
        console.log("\nFilterInResolver:", filter)
        console.log("\nProjection:", projection)
        const results = await collection.find(filter, { projection }).toArray()
        return results
      } catch (error) {
        console.error(`Error fetching ${fieldName} from MongoDB:`, error)
        throw new Error(`Failed to fetch ${fieldName}`)
      }
    }
  }

  return { Query: dynamicResolvers }
}