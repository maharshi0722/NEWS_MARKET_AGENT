import "dotenv/config";
import { createServer } from "node:http";
import { publicClient } from "./chain.js";
import { startIndexers } from "./indexer.js";
import { getCheckpoint, getJob, listJobs } from "./store.js";

const port = Number(process.env.PORT ?? 3001);
const stopIndexers = startIndexers();

const server = createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
  res.setHeader("Content-Type", "application/json");

  if (url.pathname === "/api/health") {
    const block = await publicClient.getBlockNumber();
    res.end(JSON.stringify({
      status: "ok",
      chainId: 1979,
      latestBlock: block.toString(),
      lastIndexedBlock: getCheckpoint().toString(),
      indexerLag: { blocks: (block - getCheckpoint()).toString() }
    }));
    return;
  }

  if (url.pathname === "/api/jobs") {
    res.end(JSON.stringify({ jobs: listJobs() }));
    return;
  }

  const jobMatch = url.pathname.match(/^\/api\/jobs\/(0x[a-fA-F0-9]{64})$/);
  if (jobMatch) {
    const job = getJob(jobMatch[1]);
    res.statusCode = job ? 200 : 404;
    res.end(JSON.stringify(job ?? { error: "job not found" }));
    return;
  }

  res.statusCode = 404;
  res.end(JSON.stringify({ error: "not found" }));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`backend listening on http://127.0.0.1:${port}`);
});

process.on("SIGINT", () => {
  stopIndexers();
  server.close();
});
