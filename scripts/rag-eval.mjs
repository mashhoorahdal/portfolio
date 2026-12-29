// Scores the résumé RAG against questions with known answers.
// Run after replacing public/resume.pdf or touching the pipeline:
//   node scripts/rag-eval.mjs [resume.pdf] [--verbose]
import { readFileSync } from 'node:fs';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import * as pipeline from '../src/experiments/rag/pipeline.js';

const args = process.argv.slice(2);
const verbose = args.includes('--verbose');
const file = args.find((a) => !a.startsWith('--')) ?? 'public/resume.pdf';

// [question, pattern the top result must match]; null = nothing should match.
const CASES = [
  ['What has he done with Kafka?', /Kafka event pipeline/],
  ['Tell me about his billing work', /Stripe billing/],
  ['What AI experience does he have?', /MCP|LLM/],
  ['Open source contributions?', /PyPI|notification emails|accessibility/],
  ['Where did he study?', /Government Engineering College/],
  ['How can I contact him?', /@gmail\.com/],
  ['What is his current job?', /Platform Engineer/],
  ['What frontend skills does he have?', /Frontend: React/],
  ['Does he know Kubernetes?', /Kubernetes/],
  ['How many servers does he look after?', /200\+ servers/],
  ['How did he reduce duplicate alerts?', /82%/],
  ['Has he built any mobile apps?', /React Native/],
  ['What programming languages does he know?', /Languages: Python/],
  ['What is his favourite food?', null],
  ['What is the capital of France?', null],
  ['Has he built LLM agents?', /LLM agent/],
  ['Any security scanning experience?', /vulnerability scanning/],
  ['Which databases has he used?', /PostgreSQL|MySQL/],
  ['How did he speed up credit metering?', /credit metering/],
  ['When did he graduate?', /Graduation/],
  ['Does he have any certifications?', null],
  ['What is his email address?', /@gmail\.com/],
  ['Has he integrated payments?', /Stripe/],
  ['What monitoring tools does he use?', /Observability:|OpenTelemetry|uptime/],
  ['What did he build with MCP?', /MCP server/],
  ['What company does he work for?', /Turbolab/],
  ['Does he do distributed tracing?', /tracing/],
  ['What was his CGPA?', /CGPA/],
  ['How is the weather in Doha?', null],
  ['Can you write me a poem?', null],
  ['how much experience', /of professional experience/],
  ['year', /of professional experience/],
  ['How many years of experience does he have?', /of professional experience/],
  ['How long has he been working?', /of professional experience/],
  ['kafka', /Kafka event pipeline/],
  ['react', /React/],
  ['aws', /AWS/],
  ['education', /Government Engineering College/],
  ['How old is he?', null],
  ['Who is his employer?', /Turbolab/],
  ['Has he used Terraform or Ansible?', /Ansible/],
  ['What is his phone number?', /@gmail\.com/],
  ['What degree does he have?', /B\.Tech/],
  ['Has he contributed to PyPI?', /PyPI|notification emails/],
  ['Does he have experience with React Native?', /React Native|mobile app/],
  ['How does he handle duplicate events?', /idempotent|duplicate/],
  ['Which cloud services does he know?', /AWS|Platform & Infra/],
  ['Tell me about error tracking', /Sentry/],
  ['What did he do as a software engineer?', /Software Engineer|duplicate alerts|Stripe|Kafka event|credit metering|LLM review/],
  ['Has he led a project?', /Lead developer/],
  ['What is his GitHub?', /github\.com/],
  ['What accessibility work has he done?', null],
  ['Who won the world cup?', null],
  ['What is the price of gold?', null],
  ['How do I bake bread?', null],
  ['Is he good with Docker?', /Docker/],
  ['Does he write TypeScript?', /TypeScript/],
  ['What has he built with Redis?', /Redis/],
  ['Can he do DevOps?', /Platform & Infra|operations platform|Nomad/],
  ['Which AI frameworks does he know?', /LangGraph|MCP|LLM/],
  ['Where is he based?', /Kerala/],
  ['What is he working on now?', /Platform Engineer|operations platform/],
  ['Has he worked on chatbots?', /chat UI|chatbot/],
  ['Does he have web scraping experience?', /extraction|ScrapeHero/],
  ['How does he keep servers secure?', /vulnerability|SSH/],
  ['Has he fine-tuned models?', null],
  ['Is he married?', null],
  ['What are his salary expectations?', null],
  ['Tell me a joke', null],
  ['Does he know Rust?', null],
  ['What side projects has he made?', /viralScale|RAG|LangGraph|test set/],
  ['LinkedIn?', /linkedin/],
  ['Which university did he attend?', /Government Engineering College/],
  ['Has he worked with message queues?', /Kafka/],
  ['Any experience with SQL?', /SQL/],
  ['What city does he live in?', /Kerala/],
  ['Which college is he from?', /Government Engineering College/],
  ['Does he know Next.js?', /Next\.js/],
  ['What does he do at Turbolab?', /Turbolab|operations platform/],
  ['Has he worked with Stripe?', /Stripe/],
  ['How does he debug errors in production?', /Sentry|alerts/],
  ['Can he build APIs?', /API|Django/],
  ['Has he used CI/CD pipelines?', /GitLab CI/],
  ['Does he know vector search or embeddings?', /embeddings/],
  ['What was his first job?', /Software Engineer|Turbolab/],
  ['Tell me about viralScale', /viralScale|LangGraph/],
  ['How does he stop the AI from running bad SQL?', /guard/],
  ['What are his hobbies?', null],
  ['Does he speak French?', null],
  ['Has he worked at Google?', null],
  ['What time is it?', null],
];

const doc = await getDocument({ data: new Uint8Array(readFileSync(file)), verbosity: 0 }).promise;
const items = [];
for (let p = 1; p <= doc.numPages; p++) {
  items.push(...(await (await doc.getPage(p)).getTextContent()).items);
}
const chunks = pipeline.chunkLines(pipeline.itemsToLines(items));
const embedder = await pipeline.loadEmbedder();
const vectors = await pipeline.embed(embedder, chunks.map(pipeline.embeddableText));

const MIN_PASS_RATE = 0.9;
let passed = 0;
for (const [question, expected] of CASES) {
  const queryVector = await pipeline.embedQuery(embedder, question);
  const results = pipeline
    .search(question, queryVector, vectors, chunks)
    .filter(pipeline.isMatch);
  const ok = expected ? expected.test(results[0]?.chunk.text ?? '') : results.length === 0;
  if (ok) passed += 1;
  if (!ok || verbose) {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${question}`);
    for (const { score, chunk } of results) {
      console.log(`       ${score.toFixed(3)} [${chunk.section}] ${chunk.text.slice(0, 90)}`);
    }
  }
}
console.log(`${passed}/${CASES.length} top answers correct`);
process.exitCode = passed / CASES.length < MIN_PASS_RATE ? 1 : 0;
