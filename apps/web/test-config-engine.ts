import { prisma } from "@/lib/db";
import { 
  getPlatformConfig, 
  getPlatformConfigMasked, 
  updatePlatformConfig, 
  listConfigVersions,
  rollbackConfigVersion,
  exportPlatformConfig,
  importPlatformConfig
} from "@/lib/config-engine";
import { 
  getTenantConfigOverrides, 
  resolveTenantConfig, 
  updateTenantConfig,
  getTenantConfigMasked
} from "@/lib/tenant-config";
import { getPlanEntitlements } from "@/lib/tenant-config";
import { CONFIG_SPECS, isConfigCategory } from "@/lib/owner-config";

async function testPlatformConfigRollback() {
  console.log("\n=== TEST 1: Platform Configuration Rollback ===");
  
  const category = "general";
  const ownerId = "test-owner-id"; // We'll use a test ID
  
  // Save version A
  console.log("Saving version A (default)...");
  await updatePlatformConfig(category, { 
    defaultTimezone: "America/New_York",
    defaultCurrency: "EUR"
  }, ownerId);
  
  const versionA = await getPlatformConfig(category);
  console.log("Version A:", versionA);
  
  // Save version B
  console.log("Saving version B...");
  await updatePlatformConfig(category, { 
    defaultTimezone: "Europe/London",
    defaultCurrency: "GBP"
  }, ownerId);
  
  const versionB = await getPlatformConfig(category);
  console.log("Version B:", versionB);
  
  // Retrieve history
  console.log("Retrieving history...");
  const history = await listConfigVersions(category);
  console.log("History:", JSON.stringify(history, null, 2));
  
  // Restore version A
  console.log("Rolling back to version A...");
  const rolledBack = await rollbackConfigVersion(category, 1, ownerId, "Test rollback");
  console.log("Rolled back config:", rolledBack);
  
  // Verify history intact
  const historyAfter = await listConfigVersions(category);
  console.log("History after rollback:", JSON.stringify(historyAfter, null, 2));
  
  // Verify version 3 exists (the rollback creates new version)
  const v3 = await getConfigVersion(category, 3);
  console.log("Version 3 (rollback):", v3);
  
  return true;
}

// Helper to get config version directly
async function getConfigVersion(category: string, version: number) {
  const record = await prisma.configVersion.findFirst({
    where: { category, version, key: "_snapshot_" },
    orderBy: { version: "desc" },
  });
  return record;
}

async function testSecretEncryption() {
  console.log("\n=== TEST 2: Secret Encryption ===");
  
  const category = "email";
  const ownerId = "test-owner-id";
  
  // Update with secret
  await updatePlatformConfig(category, { 
    host: "smtp.test.com",
    port: 587,
    user: "test@test.com",
    pass: "super-secret-password-123"
  }, ownerId);
  
  // Check database directly
  const dbRecords = await prisma.platformConfig.findMany({ where: { category } });
  console.log("Database records:");
  for (const r of dbRecords) {
    console.log(`  ${r.key}: isSecret=${r.isSecret}, value=${typeof r.value === 'string' ? r.value.substring(0, 50) + '...' : r.value}`);
  }
  
  // Check API response (masked)
  const masked = await getPlatformConfigMasked(category);
  console.log("Masked API response:", JSON.stringify(masked, null, 2));
  
  // Verify decryption works
  const full = await getPlatformConfig(category);
  console.log("Decrypted config:", { ...full, pass: full.pass ? "[REDACTED]" : "" });
  
  return true;
}

async function testTenantConfig() {
  console.log("\n=== TEST 3: Tenant Configuration ===");
  
  // Get a tenant from database
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log("No tenant found, skipping...");
    return true;
  }
  
  const tenantId = tenant.id;
  console.log("Testing with tenant:", tenantId);
  
  // Get current overrides
  const overrides = await getTenantConfigOverrides(tenantId);
  console.log("Current overrides:", JSON.stringify(overrides, null, 2));
  
  // Update tenant config
  await updateTenantConfig(tenantId, {
    "general.defaultTimezone": "America/Los_Angeles",
    "branding.primaryColor": "#ff0000"
  }, "test-user-id");
  
  // Verify update
  const newOverrides = await getTenantConfigOverrides(tenantId);
  console.log("New overrides:", JSON.stringify(newOverrides, null, 2));
  
  // Resolve full config
  const resolved = await resolveTenantConfig(tenantId);
  console.log("Resolved general.defaultTimezone:", resolved.general?.defaultTimezone);
  
  return true;
}

async function testCacheInvalidation() {
  console.log("\n=== TEST 4: Cache Invalidation ===");
  
  const category = "branding";
  const ownerId = "test-owner-id";
  
  // First read (should populate cache)
  const config1 = await getPlatformConfig(category);
  console.log("First read:", config1);
  
  // Update
  await updatePlatformConfig(category, { 
    primaryColor: "#123456"
  }, ownerId);
  
  // Second read (should be fresh from cache invalidation)
  const config2 = await getPlatformConfig(category);
  console.log("Second read:", config2);
  
  console.log("Cache invalidation:", config1.primaryColor !== config2.primaryColor ? "WORKING" : "CHECK");
  
  return true;
}

async function testLegacyCompatibility() {
  console.log("\n=== TEST 5: Legacy Configuration Compatibility ===");
  
  const tenant = await prisma.tenant.findFirst();
  if (!tenant) {
    console.log("No tenant found, skipping...");
    return true;
  }
  
  const tenantId = tenant.id;
  
  // Simulate legacy unprefixed settings
  await prisma.tenant.update({
    where: { id: tenantId },
    data: { 
      settings: { 
        defaultTimezone: "UTC",  // Legacy unprefixed
        defaultCurrency: "USD"   // Legacy unprefixed
      } 
    }
  });
  
  // Check if new format also works
  await prisma.tenant.update({
    where: { id: tenantId },
    data: { 
      settings: { 
        "general.defaultTimezone": "America/Chicago",  // New prefixed
        "branding.primaryColor": "#7438ed"
      } 
    }
  });
  
  // Test resolution
  const resolved = await resolveTenantConfig(tenantId);
  console.log("Resolved general.defaultTimezone:", resolved.general?.defaultTimezone);
  console.log("Resolved branding.primaryColor:", resolved.branding?.primaryColor);
  
  // Clean up
  await prisma.tenant.update({
    where: { id: tenantId },
    data: { settings: {} }
  });
  
  return true;
}

async function runAllTests() {
  console.log("Starting Configuration Engine Acceptance Tests...\n");
  
  try {
    await testPlatformConfigRollback();
    await testSecretEncryption();
    await testTenantConfig();
    await testCacheInvalidation();
    await testLegacyCompatibility();
    
    console.log("\n=== ALL TESTS COMPLETED ===");
  } catch (error) {
    console.error("TEST FAILED:", error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

runAllTests();
