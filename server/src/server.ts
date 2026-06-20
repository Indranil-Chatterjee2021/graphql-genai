import express from 'express'
import { ApolloServer, GraphQLResponse } from '@apollo/server'
//import { expressMiddleware } from '@apollo/server/express4'
import cors from 'cors'
import { parse, print, buildSchema } from 'graphql'
//import { readFileSync } from 'fs'
import { generateGraphqlQueryAndVariables } from './generateGraphqlQuery'
import { generateDynamicQueryResolvers, MyContext } from './generateResolvers'
import { getMongoClient } from './mongoOperations'

const app = express()
const port = process.env.PORT || 5000
const color = "\u001b[38;2;253;182;0m"
const resetColor = "\u001b[0m"
let apolloServer: ApolloServer | null = null

const createApolloServer = async (typeDefs: string) => {
  const schema = buildSchema(typeDefs);
  const dynamicResolvers = generateDynamicQueryResolvers(schema);
  apolloServer = new ApolloServer<MyContext>({ typeDefs, resolvers: dynamicResolvers })
  await apolloServer.start()
}

const startServer = async () => {
  // Enable CORS and JSON parsing middleware
  app.use(cors())
  app.use(express.json())

  // POST /generate endpoint: generates a GraphQL query and its variables from a given question.
  app.post("/generate", async (req, res) => {
    const { apiKey, apiType, schema, query } = req.body
    // Validate required fields.
    if (!apiKey) {
      return res.status(400).json({ error: "API key is required." })
    }
    if (!query) {
      return res.status(400).json({ error: "Query text is required." })
    }
    if (!schema) return res.status(400).json({ error: "GraphQL schema is required." })
    // Re-read the schema for generation (could be cached if unchanged)
    const typeDefs = print(parse(schema)) //print(parse(readFileSync("./src/productSchema.graphql", "utf-8")))
    await createApolloServer(typeDefs)
    try {
      const generateResult = await generateGraphqlQueryAndVariables(query, apiKey, apiType, typeDefs)
      console.log("\n\u001b[32mGenerated Query:\u001b[0m", generateResult.query)
      console.log("\n\u001b[32mGenerated Variables:\u001b[0m", generateResult.variables)
      // Return the generated query and variables to the client.
      res.json({ query: generateResult.query, variables: generateResult.variables })
    } catch (error) {
      console.error("Error generating GraphQL query:", error)
      res.status(500).json({ error: "Failed to generate the GraphQL query." })
    }
  })

  // POST /query endpoint: executes the generated GraphQL query against your MongoDB-backed GraphQL server.
  app.post("/query", async (req, res) => {
    const { query: userQuery, variables: userVariables, mongoUri } = req.body
    let parsedVariables = {}
    if (!apolloServer) return res.status(500).json({ error: "GraphQL schema has not been uploaded yet." }) // Prevent execution without schema
    if (!mongoUri) {
      return new Error("MongoDB connection string is missing in request.");
    }
    if (userVariables) {
      try {
        parsedVariables = JSON.parse(userVariables)
      } catch (e) {
        
        return res.status(400).json({ error: "Invalid JSON in variables." })
      }
    }
    console.log(`User input MongoUri: ${mongoUri}`)
    // Initialize MongoDB dynamically
    const client = await getMongoClient(mongoUri);
    const db = client.db("genai");

    try {
      const result: GraphQLResponse = await apolloServer.executeOperation(
        {
          query: userQuery,
          variables: parsedVariables,
        },
        {
          contextValue: { db } as MyContext
        }
      )
      // console.log("\n\u001b[32mGraphQL Response:\u001b[0m", JSON.stringify(result, null, 2))
      // Check if the response contains 'kind: single' before accessing singleResult.errors
      if (result.body.kind === "single" && result.body.singleResult.errors?.length) {
        return res.status(500).json({ error: result.body.singleResult.errors[0].message })
      }
      // Return the GraphQL data if no errors
      res.json(result.body.kind === "single" ? result.body.singleResult.data : { message: "Incremental response received." })
    } catch (error) {
      console.error("Error executing query:", error)
      res.status(500).json({ error: "Failed to execute GraphQL query." })
    }
  })

  app.listen(port, () => {
    console.log(`${color}Server running on http://localhost:${port}/graphql (GraphQL endpoint)${resetColor}`)
  })
}

startServer().catch(err => console.error("Error starting server:", err))