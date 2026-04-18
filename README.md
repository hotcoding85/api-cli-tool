# Campaign Spike Forwrder

A CLI tool that fetches Wikipedia pageview data and forwards campaign spike metrics to a POST endpoint.

## Usage

```bash
node main.js --article <article> --days <number>
```

## Example

```bash
node main.js --article Wealth_management --days 14
```

## Arguments

| Argument | Type | Decription |
|---|---|---|
| `--article` | string | Wikipedia article name (`Wealth_management`, ...) | `--days` | integer | Number of days to look back from today |

## Output

```
Total pageviews: 3805
Avg daily pageviews: 292.69
Top day: 20260415 (392 views)
Conversion count: 1

POST status: 200
Response snippet: {"args":{},"data":{"event_name":"campaign_spike_conversion","article":"Wealth_management","window_days":14,"total_pageviews":3805,"avg_daily_pageviews":292.6923076923077,"conversion_count":1,"top_day"....
```

## Requirements

- Node.js 18+