import http from 'k6/http';
import { Counter } from 'k6/metrics';

const allowed = new Counter('allowed_200');
const rejected = new Counter('rejected_429');
const other = new Counter('other_status');

export const options = {
  scenarios: {
    burst: { executor: 'shared-iterations', vus: 50, iterations: 300, maxDuration: '30s' },
  },
};

export default function () {
  const res = http.get('http://127.0.0.1:8081/foodfast/ltlimited/101');
  if (res.status === 200) allowed.add(1);
  else if (res.status === 429) rejected.add(1);
  else other.add(1);
}