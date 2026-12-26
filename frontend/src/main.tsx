import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import './index.css'
import App from './App.tsx'

// Docker builds set VITE_GRAPHQL_URL (for example /graphql).
// Local `npm run dev` keeps talking to the backend on port 4000.
const graphqlUrl = import.meta.env.VITE_GRAPHQL_URL || 'https://6j6aibi5jd.execute-api.ap-south-1.amazonaws.com/graphql'

const client = new ApolloClient({
  link: new HttpLink({
    uri: graphqlUrl,
  }),
  cache: new InMemoryCache(),
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ApolloProvider client={client}>
      <App />
    </ApolloProvider>
  </StrictMode>,
)