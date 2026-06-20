import { ChatGoogleGenerativeAI } from "@langchain/google-genai"
import { ChatOpenAI } from "@langchain/openai"
import { clearOperationNames, compressTypeDefs, QUERY_GENERATION_RULES, QUERY_JSON_RESPONSE_FORMAT } from "../utils"
import {
  buildSchema,
  printSchema,
  lexicographicSortSchema,
  GraphQLSchema,
  parse,
  print,
  validate,
} from "graphql"
import { sortAST } from "@apollo/utils.sortast"

interface QueryAndVariables {
  query: string
  variables?: Record<string, unknown>
}

interface LLMResponse {
  content: string
  conversationId?: string
}

const maxRetries = 5
const excludedQueries: string[] = []
let APIKEY = process.env.API_KEY || ""
let APITYPE = process.env.API_TYPE || ""

export const generateGraphqlQueryAndVariables = async (plainText: string, apiKey: string, apiType: string, typeDefs?: string, schema?: GraphQLSchema): Promise<QueryAndVariables> => {
  APIKEY = apiKey
  APITYPE = apiType
  let inputTypeDefs = ''
  let inputSchema!: GraphQLSchema

  if (!typeDefs && !schema) {
    throw new Error("Type or schema definitions are required.")
  } else if (typeDefs) {
    console.log("\n\u001b[38;2;253;182;0mBuilding schema from typeDefs...\u001b[0m")
    const builtSchema = buildSchema(typeDefs)
    inputSchema = lexicographicSortSchema(builtSchema)
    inputTypeDefs = printSchema(inputSchema)
  } else if (schema) {
    console.log("\n\u001b[38;2;253;182;0mBuilding schema from provided schema\u001b[0m")
    inputSchema = lexicographicSortSchema(schema)
    inputTypeDefs = printSchema(inputSchema)
  }
  console.log(`\n\u001b[38;2;253;182;0mGenerating GraphQL query and variables from plain text\u001b[0m: ${plainText}`)
  const results = await generateQueryWithRetry(plainText, compressTypeDefs(inputTypeDefs), inputSchema)
  return results
}

const generateQueryWithRetry = async (plainText: string, inputTypeDefs: string, inputSchema: GraphQLSchema, retryCount: number = 0, currentQuery?: string,) => {
  const isRetry = retryCount > 0
  let prompt = ''

  if (isRetry) {
    prompt = `
The previous GraphQL query attempt:
${currentQuery}

Failed with the following validation errors:
${validateQueryAgainstSchema(currentQuery!, inputSchema).join("\n")}

${excludedQueries.length ? `Note: The following queries cannot be used: ${excludedQueries.join(", ")}` : ""}

Please fix these validation errors.

${QUERY_GENERATION_RULES}

${QUERY_JSON_RESPONSE_FORMAT}
`
  } else {
    prompt = `
Given the following GraphQL schema:
${compressTypeDefs(inputTypeDefs)}

And this plain text query:
"${plainText}"

Please generate a valid GraphQL query that answers the plain text query.

${QUERY_GENERATION_RULES}

${QUERY_JSON_RESPONSE_FORMAT}
`
  }
  //console.log(`\n\u001b[3822531820mSending prompt to generativeAI model\u001b[0m: ${prompt}`)
  const response = await sendTextToModel(prompt)
  const result: QueryAndVariables = JSON.parse(response.content.replace(/```json\n|\n```/g, "").trim())
  const queryAst = parse(result.query, { noLocation: true })
  const newAst = clearOperationNames(queryAst)
  const sortedAst = sortAST(newAst)
  const generatedQuery = print(sortedAst)

  const validationErrors = validateQueryAgainstSchema(generatedQuery, inputSchema)
  if (validationErrors.length === 0) {
    const res = { query: generatedQuery, variables: result.variables }
    // console.log(`\n\u001b[38;2;253;182;0mGenerated query\u001b[0m: ${result.query}`)
    // console.log(`\n\u001b[38;2;253;182;0mVariables\u001b[0m: ${JSON.stringify(result.variables)}`)

    return res
  }
  if (retryCount >= (maxRetries || 5)) {
    throw new Error(`Could not generate valid query after ${retryCount} attempts. Last errors: ${validationErrors.join(", ")}`)
  }
  try {
    return await generateQueryWithRetry(plainText, inputTypeDefs, inputSchema, retryCount + 1, generatedQuery)
  } catch (error) {
    throw new Error(`Failed to generate query on retry ${retryCount + 1}: ${(error as Error).message}`)
  }
}

const sendTextToModel = async (text: string, conversationId?: string): Promise<LLMResponse> => {
  const messages = buildMessageHistory(text)
  const generativeAI = await initializeGenerativeAiModel(APIKEY, APITYPE)
  const response = await generativeAI.invoke(messages)

  const content = response.text || ""
  const newConversationId = conversationId || crypto.randomUUID()

  return { content, conversationId: newConversationId }
}

const buildMessageHistory = (text: string): { role: string, content: string }[] => {
  const newMessage = { role: "user", content: text }
  return [newMessage]
}

const validateQueryAgainstSchema = (queryString: string, schema: GraphQLSchema): string[] => {
  console.log("\n\u001b[38;2;253;182;0mValidating query against schema\u001b[0m")

  if (!schema) {
    throw new Error("Schema not initialized")
  }

  try {
    const queryDoc = parse(queryString)
    const errors = validate(schema, queryDoc)
    return errors.map((error) => error.message)
  } catch (error) {
    console.error(`Error validating query: ${(error as Error).message}`)
    return [(error as Error).message]
  } finally {
    console.log("\n\u001b[38;2;253;182;0mQuery validated\u001b[0m")
  }
}

const initializeGenerativeAiModel = async (apiKey: string, apiType: string): Promise<ChatGoogleGenerativeAI | ChatOpenAI> => {
  console.log(`\n\u001b[38;2;253;182;0mAPI Type (initializeGenerativeAiModel)\u001b[0m: ${apiType}`)
  let genaiModel: ChatGoogleGenerativeAI | ChatOpenAI
  if (apiType.includes("googleapi")) {
    genaiModel = new ChatGoogleGenerativeAI({
      apiKey: apiKey,
      model: "gemini-1.5-pro",
      temperature: 0.9,
      topP: 0.95,
      topK: 0,
      maxOutputTokens: 2048,
    })
  } else {
    genaiModel = new ChatOpenAI({
      apiKey: apiKey,
      modelName: "gpt-4o",
      openAIApiKey: apiKey,
      temperature: 0.9,
      maxTokens: 2048,
    })
  }
  return genaiModel
}