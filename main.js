const https = require('https');

function formatDate(date) {
    return date.toISOString().slice(0, 10).replace(/-/g, '');
}

function httpsGet(url) {
    return new Promise((resolve, reject) => {
       const options = {
            headers: {
                "User-Agent": "campaign-spike-forwarder/1.0"
            }
        }; 
        https.get(url, options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(data) }));
        }).on('error', (err) => {
            reject(err);
        });
    });
}

function httpsPost(url, payload) {
    return new Promise((resolve, reject) => {
        const data = JSON.stringify(payload);
        const options = {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data),
                "User-Agent": "campaign-spike-forwarder/1.0"
            }
        };

        const [host, ...partParts] = url.replace("https://", "").split('/');
        const req = https.request({ hostname: host, path: '/' + partParts.join('/'), ...options }, (res) => {
            let responseData = '';
            res.on('data', (chunk) => {
                responseData += chunk;
            });
            res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(responseData) }));
        });

        req.on('error', (err) => {
            reject(err);
        });

        req.write(data);
        req.end();
    });
}

async function main() {
    const args = process.argv.slice(2);
    const articleFlag = args.indexOf("--article");
    const dataFlag = args.indexOf("--days");

    if (articleFlag === -1 || dataFlag === -1) {
        console.error("Usage: node main.js --article <name> --days <days>");
        process.exit(1);
    }

    const article = args[articleFlag + 1];
    const days = parseInt(args[dataFlag + 1], 10);

    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - days);

    const START = formatDate(start);
    const END = formatDate(today);

    const url = `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia.org/all-access/all-agents/${article}/daily/${START}/${END}`;

    const {body} = await httpsGet(url);
    const items = body.items;

    const total = items.reduce((sum, item) => sum + item.views, 0);

    const avg = total / items.length;
    const conversionCount = items.filter((item) => item.views >= avg * 1.25).length;
    const topItem = items.reduce((max, item) => item.views > max.views ? item : max, items[0]);

    const topDate = topItem.timestamp.slice(0, 8);

    console.log(`Total pageviews: ${total}`);
    console.log(`Average pageviews: ${avg.toFixed(2)}`);
    console.log(`Conversion count: ${conversionCount}`);
    console.log(`Top day: ${topDate} with ${topItem.views} views`);

    const payload = {
        event_name: "campaign_spike_conversion",
        article,
        window_days: days,
        total_pageviews: total,
        avg_daily_pageviews: avg,
        conversion_count: conversionCount,
        top_day: {
            date: topDate,
            pageviews: topItem.views
        }
    };

    const post = await httpsPost("https://postman-echo.com/post", payload);
    console.log("POST response status:", post.status);
    console.log("Response snippet:", JSON.stringify(post.body).slice(0, 200) + "...");
}

main().catch((err) => {
    console.error("Error:", err);
    process.exit(1);
});
