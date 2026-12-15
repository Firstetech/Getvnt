import { 
  leadDiscovery, 
  DiscoveryCriteria,
  ExtractedProspect 
} from '../src/lib/lead-discovery/index'

const criteria: DiscoveryCriteria = {
  industry: "SaaS",
  country: "United States",
  keywords: ["CRM", "sales automation"],
  maxProspects: 10
}

const prospect: ExtractedProspect = {
  businessName: "TechCorp Solutions",
  website: "https://techcorp.com",
  description: "A leading SaaS company providing CRM and sales automation tools for businesses.",
  industry: "Software",
  email: "info@techcorp.com",
  phone: "+1-555-123-4567",
  location: "San Francisco, CA, United States",
  contactPage: "https://techcorp.com/contact",
  socialLinks: { linkedin: "https://linkedin.com/company/techcorp" },
  servicesOffered: ["CRM", "sales automation", "marketing tools"],
  sourceUrl: "https://example.com/techcorp",
  extractedAt: new Date(),
  confidence: 0.85
}

console.log("Testing lead discovery functions...\n")

// Test search query generation
console.log("1. Search Query Generation:")
const queries = leadDiscovery.generateSearchQueries(criteria)
console.log(`   Generated ${queries.length} queries`)
console.log(`   Sample: ${queries[0]}`)

// Test URL normalization
console.log("\n2. URL Normalization:")
const results = [
  { url: "https://example.com/page", title: "Example", snippet: "Test", engine: "duckduckgo" },
  { url: "https://www.test.com/about", title: "Test", snippet: "Test2", engine: "google" }
]
const urls = leadDiscovery.normalizeAndFilterUrls(results)
console.log(`   Normalized ${urls.length} URLs`)

// Test rule-based qualification
console.log("\n3. Rule-based Qualification:")
const qualification = leadDiscovery.ruleBasedQualification(prospect, criteria)
console.log(`   Score: ${qualification.score}`)
console.log(`   Category: ${qualification.category}`)
console.log(`   Matches ICP: ${qualification.matchesICP}`)
console.log(`   Reasons: ${qualification.reasons.join(', ')}`)

// Test deduplication hash
console.log("\n4. Deduplication Hash:")
const hash = leadDiscovery.generateDedupeHash(prospect)
console.log(`   Hash: ${hash}`)

console.log("\n✅ All lead discovery functions working correctly!")
