import React from "react"
import "../css/Popup.css"

export const Popup: React.FC<{ onClose: () => void }> = ({ onClose }) => {
return (
<div className="popup-container">
<div className="popup">
<button className="close-btn" onClick={onClose}>❌</button>
<h2>AI-Powered GraphQL Query & Database Integration</h2>

<p>
GraphQL revolutionizes data fetching, but manually crafting queries can be complex.
<strong>AI-powered GraphQL query generation</strong> allows developers to describe their data needs in natural language, generating executable queries instantly.
To enhance accuracy, users can upload their GraphQL schema, enabling AI to generate queries tailored to their specific data model.
</p>


<h3>🔍 Valid Queries for Real Data</h3>
<p className="highlight-text">
Not only does AI generate GraphQL queries, but these queries are
<strong> fully functional and can retrieve actual data from databases like MongoDB</strong>—ensuring that they are accurate and usable.
</p>

<h3>✅ Key Benefits</h3>
<ul>
<li><strong>🚀 Faster Development:</strong> Automates complex query writing for efficient workflow.</li>
<li><strong>🤖 AI Interpretation:</strong> Translates plain language into executable GraphQL queries.</li>
<li><strong>✅ Verified Query Execution:</strong> Queries can be used directly to fetch data from databases like MongoDB.</li>
<li><strong>📦 Optimized Performance:</strong> Ensures structured queries for seamless execution.</li>
</ul>

<h3>🔍 How It Works</h3>
<p className="highlight-text">
Start by selecting the <strong><em>API Type</em></strong> from a dropdown menu—choose between <em>Google API, OpenAI</em>, or a custom integration.
Enter your <em>API Key</em> to authenticate and enable AI-powered query generation.
Next, upload your <strong><em>GraphQL schema</em></strong> to ensure queries align with your data structure.

Provide a <strong>natural language query</strong> describing the data you need, and AI generates an optimized GraphQL query.
If you want to validate and retrieve data from <em>MongoDB</em>, confirm when prompted: <em>"Do you want to fetch data from MongoDB?" </em>
Enter your <strong><em>Mongo URI</em></strong> to connect to your database, where the system checks for the specified collection.

Finally, the validated query executes, retrieving real-time data and displaying results on the page! 🚀
</p>

</div>
</div>
)
}