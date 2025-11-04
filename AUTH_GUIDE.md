# API Authentication Guide

Your load testing orchestrator now supports multiple authentication methods for REST API and gRPC tests!

## Supported Authentication Types

### 1. **Bearer Token** (JWT/OAuth)
### 2. **API Key**
### 3. **Basic Authentication**
### 4. **No Authentication**

---

## REST API Authentication

### Bearer Token (Most Common)

Used for JWT tokens, OAuth access tokens, etc.

```json
{
  "config": {
    "name": "API Test with Bearer Token",
    "type": "http",
    "duration": "2m",
    "vus": 20,
    "target": {
      "base_url": "https://api.example.com",
      "endpoint": "/api/v1/protected",
      
      "auth_type": "bearer",
      "bearer_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    }
  }
}
```

**Generates Header:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

### API Key

Used for API key authentication with custom header names.

```json
{
  "config": {
    "name": "API Test with API Key",
    "type": "http",
    "duration": "2m",
    "vus": 20,
    "target": {
      "base_url": "https://api.example.com",
      "endpoint": "/api/v1/data",
      
      "auth_type": "apikey",
      "api_key": "sk_live_1234567890abcdef",
      "api_key_header": "X-API-Key"
    }
  }
}
```

**Generates Header:**
```
X-API-Key: sk_live_1234567890abcdef
```

**Default header name:** If you don't specify `api_key_header`, it defaults to `X-API-Key`.

**Common API Key Headers:**
- `X-API-Key` (default, common)
- `X-Api-Key` (case variation)
- `api-key` (lowercase)
- `apikey` (no dash)
- `Authorization` (some APIs use this)

---

### Basic Authentication

Used for username/password authentication.

```json
{
  "config": {
    "name": "API Test with Basic Auth",
    "type": "http",
    "duration": "2m",
    "vus": 20,
    "target": {
      "base_url": "https://api.example.com",
      "endpoint": "/api/v1/admin",
      
      "auth_type": "basic",
      "basic_auth_user": "admin",
      "basic_auth_pass": "secretpassword"
    }
  }
}
```

**Generates Header:**
```
Authorization: Basic YWRtaW46c2VjcmV0cGFzc3dvcmQ=
```
(Base64 encoded username:password)

---

### No Authentication

If you don't need authentication, simply omit the `auth_type` field or set it to `"none"`:

```json
{
  "config": {
    "name": "Public API Test",
    "type": "http",
    "duration": "2m",
    "vus": 20,
    "target": {
      "base_url": "https://api.example.com",
      "endpoint": "/api/v1/public"
    }
  }
}
```

---

## gRPC Authentication

gRPC uses metadata for authentication instead of HTTP headers.

### Bearer Token (gRPC)

```json
{
  "config": {
    "name": "gRPC Test with Bearer Token",
    "type": "grpc",
    "duration": "3m",
    "vus": 15,
    "target": {
      "grpc_host": "grpc.example.com",
      "grpc_port": "50051",
      "service": "UserService",
      "grpc_use_tls": true,
      
      "auth_type": "bearer",
      "bearer_token": "your-grpc-token",
      
      "methods": [
        {
          "name": "GetUser",
          "request": "{\"user_id\": 1}"
        }
      ]
    }
  }
}
```

**Generates Metadata:**
```
authorization: Bearer your-grpc-token
```

---

### API Key (gRPC)

```json
{
  "config": {
    "name": "gRPC Test with API Key",
    "type": "grpc",
    "duration": "3m",
    "vus": 15,
    "target": {
      "grpc_host": "grpc.example.com",
      "grpc_port": "50051",
      "service": "DataService",
      
      "auth_type": "apikey",
      "api_key": "your-api-key",
      "api_key_header": "x-api-key",
      
      "methods": [
        {
          "name": "FetchData",
          "request": "{}"
        }
      ]
    }
  }
}
```

**Generates Metadata:**
```
x-api-key: your-api-key
```

---

## Combining with Custom Headers

You can still use custom headers alongside authentication:

```json
{
  "config": {
    "type": "http",
    "target": {
      "base_url": "https://api.example.com",
      
      "auth_type": "bearer",
      "bearer_token": "your-token",
      
      "headers": {
        "X-Custom-Header": "custom-value",
        "X-Request-ID": "12345",
        "User-Agent": "LoadTestOrchestrator/1.0"
      }
    }
  }
}
```

**Both authentication and custom headers will be included!**

---

## Security Best Practices

### ⚠️ **Never Commit Secrets to Git**

**Bad:**
```json
{
  "bearer_token": "sk_live_real_token_123456"
}
```

**Good - Use Environment Variables:**

1. Store secrets externally
2. Use environment variables in your CI/CD
3. Rotate tokens regularly

### 🔒 **Use HTTPS/TLS**

For REST APIs:
```json
{
  "base_url": "https://api.example.com"  // ✅ HTTPS
}
```

For gRPC:
```json
{
  "grpc_use_tls": true  // ✅ Enable TLS
}
```

### 🚫 **Don't Test with Production Tokens**

- Use staging/test environment tokens
- Create dedicated load testing accounts
- Limit token permissions to read-only when possible

---

## Examples by Use Case

### Testing Stripe API

```json
{
  "target": {
    "base_url": "https://api.stripe.com",
    "endpoint": "/v1/customers",
    "auth_type": "bearer",
    "bearer_token": "sk_test_your_test_token"
  }
}
```

### Testing GitHub API

```json
{
  "target": {
    "base_url": "https://api.github.com",
    "endpoint": "/user/repos",
    "auth_type": "bearer",
    "bearer_token": "ghp_your_personal_access_token"
  }
}
```

### Testing AWS API Gateway

```json
{
  "target": {
    "base_url": "https://your-api-id.execute-api.region.amazonaws.com",
    "endpoint": "/prod/resource",
    "auth_type": "apikey",
    "api_key": "your-api-gateway-key",
    "api_key_header": "x-api-key"
  }
}
```

### Testing with Custom OAuth

```json
{
  "target": {
    "base_url": "https://api.example.com",
    "endpoint": "/api/v1/data",
    "auth_type": "bearer",
    "bearer_token": "eyJhbGc..."
  }
}
```

---

## Using via Web UI

When using the web interface at http://localhost:3000:

1. Select your test type (REST API or gRPC)
2. Fill in the endpoint/service details
3. **Expand "Authentication" section**
4. Select authentication type:
   - **None** - No authentication
   - **Bearer Token** - Paste your JWT/OAuth token
   - **API Key** - Enter your API key and header name
   - **Basic Auth** - Enter username and password
5. Run your test!

---

## Testing Authentication

### Verify Authentication Works

Run a quick test to ensure your auth is correct:

```bash
curl -X POST http://localhost:8088/api/v1/run-test \
  -H "Content-Type: application/json" \
  -d '{
    "config": {
      "name": "Auth Test",
      "type": "http",
      "duration": "10s",
      "vus": 1,
      "target": {
        "base_url": "https://your-api.com",
        "endpoint": "/protected",
        "auth_type": "bearer",
        "bearer_token": "your-token"
      }
    }
  }'
```

Check the results - you should see successful 2xx responses!

---

## Troubleshooting

### 401 Unauthorized Errors

**Problem:** High failure rate, 401 status codes

**Solutions:**
1. Verify your token/key is correct
2. Check if token has expired
3. Ensure correct header name for API keys
4. Verify the API URL is correct

### 403 Forbidden Errors

**Problem:** Authentication works but access denied

**Solutions:**
1. Token may lack required permissions
2. Rate limiting may be active
3. IP address may be blocked
4. Check API documentation for required scopes

### Authentication Not Being Sent

**Problem:** Seeing 401 errors, authentication seems ignored

**Solutions:**
1. Ensure `auth_type` is set correctly
2. Check spelling of auth fields
3. Verify token/key value is not empty
4. Look at k6 dashboard logs for header info

---

## Advanced: Per-Endpoint Authentication

If you need different authentication for different endpoints, use custom headers:

```json
{
  "target": {
    "base_url": "https://api.example.com",
    "endpoints": [
      {
        "method": "GET",
        "path": "/public",
        "headers": {}
      },
      {
        "method": "GET",
        "path": "/protected",
        "headers": {
          "Authorization": "Bearer token-for-this-endpoint"
        }
      }
    ]
  }
}
```

---

## Complete Example Files

Check the `/examples` directory for complete working examples:

- `http-test-with-auth.json` - Bearer token example
- `http-test-apikey.json` - API key example
- `http-test-basic-auth.json` - Basic auth example
- `grpc-test-with-auth.json` - gRPC with authentication

---

**Need help?** Open an issue or check the [README.md](README.md) for more information!

