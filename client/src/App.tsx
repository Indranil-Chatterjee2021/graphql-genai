import React, { useState, useEffect } from "react"
import "./css/App.css"
import { Popup, ErrorPopup, LoadingPopup, MongoUriPopup } from "./components"

export const App: React.FC = () => {
  // --- State Variables ---
  const [showPopup, setShowPopup] = useState(false)
  const [apiType, setApiType] = useState("")
  const [apiKey, setApiKey] = useState("")
  const [query, setQuery] = useState("")
  const [generatedQuery, setGeneratedQuery] = useState("")
  const [variables, setVariables] = useState("")
  const [error, setError] = useState("")
  const [fetchChoice, setFetchChoice] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingData, setIsFetchingData] = useState(false)
  const [dataOutput, setDataOutput] = useState<string | null>(null)
  const [schema, setSchema] = useState("")
  const [mongoUri, setMongoUri] = useState<string>(() => sessionStorage.getItem("mongoUri") || '')
  const [showLoadingMessage, setShowLoadingMessage] = useState(false)
  const [showErrorPopup, setShowErrorPopup] = useState(false)
  const [showLoadingPopup, setShowLoadingPopup] = useState(false)
  const [showMongoUriPopup, setShowMongoUriPopup] = useState(false)

  // --- Effects ---
  useEffect(() => {
    if (fetchChoice === "yes" && mongoUri && generatedQuery) {
      fetchData()
    }
  }, [fetchChoice, mongoUri, generatedQuery])

  useEffect(() => {
    const hasSeenPopup = sessionStorage.getItem("hasSeenPopup")
    if (!hasSeenPopup) {
      setShowPopup(true)
    }
  }, [])

  useEffect(() => {
    if (fetchChoice === "yes" && !sessionStorage.getItem('mongoUri')) {
      setShowMongoUriPopup(true)
    } else {
      setShowMongoUriPopup(false)
    }
  }, [fetchChoice])

  useEffect(() => {
    setShowErrorPopup(!!error)
  }, [error])

  useEffect(() => {
    setShowLoadingPopup(isFetchingData)
  }, [isFetchingData])

  // --- Event Handlers ---
  const handleClosePopup = () => {
    sessionStorage.setItem("hasSeenPopup", "true")
    setShowPopup(false)
  }

  const handleCloseErrorPopup = () => {
    setError("")
    setFetchChoice("")
  }

  const handleMongoUriSubmit = (uri: string) => {
    setMongoUri(uri)
    sessionStorage.setItem('mongoUri', uri)
    setShowMongoUriPopup(false)
    fetchData()
  }

  const handleCloseMongoUriPopup = () => {
    setShowMongoUriPopup(false)
  }

  const handleGenerate = async () => {
    setGeneratedQuery("")
    setVariables("")
    setFetchChoice("")
    setDataOutput(null)
    setError("")
    setIsLoading(true)

    try {
      const response = await fetch("http://localhost:5000/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, apiType, schema, query }),
      })

      const data = await response.json()

      if (data.errors) {
        setError(data.errors[0].message)
        setGeneratedQuery("")
        setVariables("")
      } else {
        setGeneratedQuery(data.query)
        setVariables(JSON.stringify(data.variables, null, 2))
      }
    } catch (err) {
      const errorMessage = err instanceof Error
        ? err.message.includes("ERR_CONNECTION_REFUSED")
          ? "Server is not running or refused the connection. Please check if the backend is up and accepting requests."
          : err.message.includes("Failed to fetch")
            ? "Server is not reachable. Check your network or backend status."
            : `Request failed: ${err.message}`
        : "An unexpected error occurred."

      setError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  const handleYesClick = () => {
    setFetchChoice("yes")
    setDataOutput(null)
    const storedUri = sessionStorage.getItem('mongoUri')
    if (storedUri) {
      setMongoUri(storedUri)
      fetchData()
    }
  }

  const fetchData = async () => {
    if (!generatedQuery || !mongoUri) return

    setIsFetchingData(true)
    const startTime = Date.now()
    const minimumDisplayTime = 3000 // Minimum time to show loading popup

    try {
      const response = await fetch("http://localhost:5000/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: generatedQuery, variables, mongoUri }),
      })
      const result = await response.json()
      const endTime = Date.now()
      const elapsedTime = endTime - startTime
      const remainingTime = Math.max(0, minimumDisplayTime - elapsedTime)

      setTimeout(() => {
        setIsFetchingData(false)
        if (result.error) {
          setError(result.error || "Failed to fetch data due to server errors.")
          setDataOutput(null)
        } else {
          setDataOutput(JSON.stringify(result, null, 2))
        }
      }, remainingTime)
    } catch (err) {
      setIsFetchingData(false)
      setError("Failed to fetch data from MongoDB.")
    }
  }

  // --- Render ---
  return (
    <div>
      {showPopup && <Popup onClose={handleClosePopup} />}
      {showErrorPopup && <ErrorPopup message={error} onClose={handleCloseErrorPopup} />}
      {showLoadingPopup && <LoadingPopup />}
      {showMongoUriPopup && (
        <MongoUriPopup
          onClose={handleCloseMongoUriPopup}
          onSubmit={handleMongoUriSubmit}
          initialUri={mongoUri}
        />
      )}

      {/* Header Section */}
      <div className="header-container">
        <img src="/graphql-icon.svg" alt="GraphQL Logo" className="graphql-logo" />
        <div>
          <h2 className="header-title">AI-Powered GraphQL Query & Database Integration</h2>
          <h4 className="header-subtitle">Leverage AI to generate GraphQL queries from plain text</h4>
        </div>
        <img src="/graphql-icon.svg" alt="GraphQL Logo" className="graphql-logo" />
      </div>
      <p className="developer-note">{"{ "}Developed By: Indranil Chatterjee{" }"}</p>

      {/* API Type and Key Input */}
      <div className="api-settings-inline">
        <label className="label-style">Select API Type</label>
        <select
          className="dropdown-style"
          onChange={(e) => setApiType(e.target.value)}
        >
          <option value=""></option>
          <option value="googleapi">GoogleAPI</option>
          <option value="openapi">OpenAPI</option>
        </select>
        <input
          type="password"
          className="input-style"
          placeholder="Enter API Key"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
        />
      </div>

      <h5 style={{ color: "#73c6b6", textAlign: "center" }}>
        Note: Obtain an API key from the provider's website if you don't have one.
      </h5>

      {/* Main Content Container */}
      <div className="main-container">
        {/* Column 1: Schema Input */}
        <div className="column">
          <h4 className="section-title">schema.graphql</h4>
          <textarea
            className="schema-input"
            placeholder="Paste your GraphQL schema here"
            value={schema}
            onChange={(e) => {
              setSchema(e.target.value)
              e.target.style.height = "auto"
              e.target.style.height = `${Math.min(e.target.scrollHeight, 500)}px`
            }}
          />
          <input
            type="text"
            className="input-style"
            placeholder="Enter Your Question"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {/* Generate Button */}
          {apiKey && schema && query && (
            <div className="button-container">
              <button onClick={handleGenerate} disabled={isLoading} className="generate-button">
                {isLoading ? <div className="spinner"></div> : "Generate GraphQL Query"}
              </button>
            </div>
          )}
        </div>

        {/* Column 2: Generated Query, Variables, Mongo Fetch & MongoUri */}
        <div className="column">
          <h4 className="section-title">query.graphql</h4>
          <textarea className="graphql-query" placeholder="Query not set" value={generatedQuery} readOnly></textarea>
          <h4 className="section-title" style={{ marginTop: "0px" }}>variables.json</h4>
          <textarea className="graphql-variables" placeholder="Variables not set" value={variables} readOnly></textarea>
          {/* Fetch Data Section & MongoDB URI Input */}
          {generatedQuery && !error && (
            <div>
              {/* Fetch Data Section */}
              <div className="fetch-data-prompt">
                <h4 className="section-title fetch-question">
                  <span>Do you want to fetch data from MongoDB ?</span>
                </h4>
                <div className="choice-container">
                  <button
                    className="choice-button yes-button"
                    onClick={handleYesClick}
                    disabled={isFetchingData && !mongoUri}
                  >
                    {isFetchingData && !mongoUri ? <div className="spinner"></div> : "✅ Yes"}
                  </button>
                  <button
                    className="choice-button no-button"
                    onClick={() => setFetchChoice("no")}
                    disabled={isFetchingData}
                  >
                    ❌ No
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Column 3: Data Output & Loading Spinner */}
        <div className="column">
          <h4 className="section-title">{!dataOutput ? "No data for output" : "Data Output"}</h4>
          {/* Display Fetched Data */}
          {fetchChoice === "yes" && mongoUri && !error && dataOutput && (
            <div>
              <textarea readOnly className="output-data" value={dataOutput || "No data for output"}></textarea>
              <h4 className="data-count">
                Total No Of Documents Found :{" "}
                {(Object.values(JSON.parse(dataOutput || "{}")).find(Array.isArray) || []).length}
              </h4>
            </div>
          )}

          {/* Loading Spinner During Data Fetch (for cases where minimum display time hasn't elapsed) */}
          {fetchChoice === "yes" && mongoUri && isFetchingData && !dataOutput && !error && (
            <div className="spinner-container">
              <div className="spinner"></div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}