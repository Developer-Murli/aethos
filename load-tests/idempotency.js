import http from 'k6/http';
import { Counter } from 'k6/metrics';

const ok = new Counter('status_200');
const inProgress = new Counter('status_409');
const other = new Counter('status_other');

export const options = {
  scenarios: {
    duplicates: { executor: 'shared-iterations', vus: 50, iterations: 50, maxDuration: '30s' },
  },
};

export function setup() {
  return { key: 'k6-' + Date.now() };   // one fresh key shared by every virtual user
}

export default function (data) {
  const url = __ENV.URL || 'http://127.0.0.1:8081/foodfast/ltpay';
  const res = http.post(url, JSON.stringify({ amount: 500 }), {
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': data.key },
  });
  if (res.status === 200) ok.add(1);
  else if (res.status === 409) inProgress.add(1);
  else other.add(1);
}