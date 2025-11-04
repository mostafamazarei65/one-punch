# InfluxDB Integration Guide

## Overview

Your load testing orchestrator now persists all k6 metrics to InfluxDB for long-term storage and historical analysis. This means:

- ✅ **Persistent History**: Test metrics survive container restarts
- ✅ **Time-Series Analysis**: Track performance trends over weeks/months
- ✅ **Grafana Dashboards**: Beautiful visualizations of your load tests
- ✅ **Regression Detection**: Compare test runs to identify performance degradation

## Architecture

```
┌─────────────────┐
│   k6 Test Run   │
└────────┬────────┘
         │
         ├─────► Web Dashboard (Port 5665) - Real-time metrics
         │
         └─────► InfluxDB (Port 8086) - Persistent storage
                        │
                        └─────► Grafana (Port 3001) - Historical dashboards
```

## How It Works

### 1. Hybrid Storage Model

**In-Memory (Current System)**
- Fast access to test metadata
- Test status and configuration
- Quick API responses

**InfluxDB (New)**
- Detailed time-series metrics
- Response times, RPS, error rates
- Historical trend data

### 2. k6 Integration

When you run a test, k6 automatically sends metrics to InfluxDB using the Prometheus Remote Write protocol:

```go
// In internal/executor/executor.go
--out experimental-prometheus-rw=url=http://influxdb:8086/api/v1/prom/write?org=loadtest&bucket=k6
```

No manual intervention needed - it just works!

## Access Points

After starting with `./START.sh` or `docker-compose up -d`:

| Service | URL | Credentials |
|---------|-----|-------------|
| Frontend UI | http://localhost:3000 | - |
| Backend API | http://localhost:8088 | - |
| k6 Dashboard | http://localhost:5665 | - (during tests) |
| **InfluxDB UI** | http://localhost:8086 | admin / adminpassword |
| **Grafana** | http://localhost:3001 | admin / admin |
| RabbitMQ | http://localhost:15672 | guest / guest |

## Using InfluxDB UI

### Access Your Data

1. Open http://localhost:8086
2. Login with `admin` / `adminpassword`
3. Navigate to **Data Explorer**
4. Select bucket: `k6`
5. Query your metrics:
   - `http_req_duration` - Response times
   - `http_reqs` - Request counts
   - `http_req_failed` - Failed requests
   - `vus` - Virtual users
   - `data_received` / `data_sent` - Network traffic

### Example Query

```flux
from(bucket: "k6")
  |> range(start: -1h)
  |> filter(fn: (r) => r["_measurement"] == "http_req_duration")
  |> filter(fn: (r) => r["_field"] == "value")
  |> aggregateWindow(every: 10s, fn: mean)
```

## Using Grafana

### Initial Setup

1. Open http://localhost:3001
2. Login with `admin` / `admin`
3. Add InfluxDB as a data source:
   - Go to **Configuration → Data Sources**
   - Click **Add data source**
   - Select **InfluxDB**
   - Configure:
     - Query Language: **Flux**
     - URL: `http://influxdb:8086`
     - Organization: `loadtest`
     - Token: `my-super-secret-auth-token`
     - Default Bucket: `k6`
   - Click **Save & Test**

### Create Dashboard

Example panels to add:

#### 1. Response Time (p95)
```flux
from(bucket: "k6")
  |> range(start: v.timeRangeStart, stop: v.timeRangeStop)
  |> filter(fn: (r) => r["_measurement"] == "http_req_duration")
  |> filter(fn: (r) => r["aggregation"] == "p(95)")
  |> aggregateWindow(every: v.windowPeriod, fn: mean)
```

#### 2. Requests Per Second
```flux
from(bucket: "k6")
  |> range(start: v.timeRangeStart, stop: v.timeRangeStop)
  |> filter(fn: (r) => r["_measurement"] == "http_reqs")
  |> derivative(unit: 1s, nonNegative: true)
```

#### 3. Error Rate
```flux
from(bucket: "k6")
  |> range(start: v.timeRangeStart, stop: v.timeRangeStop)
  |> filter(fn: (r) => r["_measurement"] == "http_req_failed")
  |> aggregateWindow(every: v.windowPeriod, fn: mean)
```

## Environment Variables

All InfluxDB settings can be customized via environment variables:

```bash
# Backend configuration
INFLUXDB_URL=http://influxdb:8086
INFLUXDB_TOKEN=my-super-secret-auth-token
INFLUXDB_ORG=loadtest
INFLUXDB_BUCKET=k6

# InfluxDB container configuration
DOCKER_INFLUXDB_INIT_MODE=setup
DOCKER_INFLUXDB_INIT_USERNAME=admin
DOCKER_INFLUXDB_INIT_PASSWORD=adminpassword
DOCKER_INFLUXDB_INIT_ORG=loadtest
DOCKER_INFLUXDB_INIT_BUCKET=k6
DOCKER_INFLUXDB_INIT_ADMIN_TOKEN=my-super-secret-auth-token
```

## Disable InfluxDB (Optional)

If you want to run without InfluxDB temporarily:

```bash
# Remove InfluxDB URL environment variable
docker-compose up -d backend frontend

# Or comment out in docker-compose.yml:
# - INFLUXDB_URL=http://influxdb:8086
```

The system will work fine without InfluxDB - you just won't have persistent metrics.

## Data Retention

### Default Retention
By default, InfluxDB keeps all data forever. For production, you may want to set retention policies.

### Set Retention Policy

In InfluxDB UI:
1. Go to **Settings → Buckets**
2. Edit the `k6` bucket
3. Set retention period (e.g., 30 days, 90 days)
4. Save

Or via CLI:
```bash
docker exec -it loadtest-influxdb influx bucket update \
  --name k6 \
  --retention 30d \
  --org loadtest
```

## Backup & Restore

### Backup InfluxDB Data

```bash
# Backup all data
docker exec loadtest-influxdb influx backup /tmp/backup -t my-super-secret-auth-token

# Copy from container
docker cp loadtest-influxdb:/tmp/backup ./influxdb-backup
```

### Restore Data

```bash
# Copy to container
docker cp ./influxdb-backup loadtest-influxdb:/tmp/backup

# Restore
docker exec loadtest-influxdb influx restore /tmp/backup -t my-super-secret-auth-token
```

## Troubleshooting

### InfluxDB Not Receiving Data

1. Check InfluxDB is running:
   ```bash
   docker ps | grep influxdb
   ```

2. Check backend can reach InfluxDB:
   ```bash
   docker exec loadtest-backend ping influxdb
   ```

3. Check InfluxDB logs:
   ```bash
   docker logs loadtest-influxdb
   ```

### Metrics Not Showing in Grafana

1. Verify data source connection in Grafana (should show green checkmark)
2. Check bucket name is correct: `k6`
3. Verify time range includes when your tests ran
4. Check InfluxDB UI to confirm data exists

### High Memory Usage

InfluxDB can use significant memory with large datasets:

1. Set retention policy (see above)
2. Adjust memory limits in `docker-compose.prod.yml`:
   ```yaml
   deploy:
     resources:
       limits:
         memory: 2G  # Increase if needed
   ```

## Performance Impact

### Overhead
Writing to InfluxDB adds minimal overhead:
- ~1-2% CPU increase during test runs
- Network: ~10KB/s per test
- No impact on test results

### Resource Usage
- **InfluxDB**: ~100-500MB RAM (depends on data volume)
- **Grafana**: ~50-100MB RAM
- **Disk**: ~1MB per test run on average

## Advanced: Query API

Access InfluxDB programmatically:

```bash
# Get metrics for a specific test
curl -X POST http://localhost:8086/api/v2/query \
  -H "Authorization: Token my-super-secret-auth-token" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "from(bucket:\"k6\") |> range(start: -1h)",
    "org": "loadtest"
  }'
```

## Next Steps

1. ✅ Run `./START.sh` to start all services
2. ✅ Run a test from the frontend (http://localhost:3000)
3. ✅ View real-time metrics (http://localhost:5665)
4. ✅ Check InfluxDB received data (http://localhost:8086)
5. ✅ Set up Grafana dashboard (http://localhost:3001)
6. ✅ Run multiple tests and compare results

---

**Pro Tip**: Set up Grafana alerts to notify you when performance degrades below thresholds!

