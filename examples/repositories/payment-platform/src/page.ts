/**
 * The checkout page: one screen where a customer pays by card. It calls the interface of
 * `server.ts`, so a test that drives a browser through it exercises the whole platform.
 * Every element a test reaches has a `data-test` name.
 */

/** The page, as the server sends it for `GET /`. */
export const CHECKOUT_PAGE = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Checkout</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; margin: 0; background: #f6f6f3; color: #1f2328; }
  main { max-width: 26rem; margin: 3rem auto; padding: 1.5rem; background: #fff; border: 1px solid #d0d7de; border-radius: 8px; }
  label { display: block; margin-top: 1rem; font-weight: 600; }
  input, select, button { font: inherit; margin-top: 0.25rem; width: 100%; padding: 0.5rem; box-sizing: border-box; }
  button { margin-top: 1.5rem; background: #1f6feb; color: #fff; border: 0; border-radius: 6px; cursor: pointer; }
  output { display: block; margin-top: 1rem; min-height: 1.5em; }
</style>
</head>
<body>
<main>
  <h1>Checkout</h1>
  <form data-test="checkout">
    <label for="amount">Amount, in cents</label>
    <input id="amount" name="amount" type="number" min="1" value="2500" data-test="amount">
    <label for="currency">Currency</label>
    <select id="currency" name="currency" data-test="currency">
      <option>EUR</option><option>GBP</option><option>USD</option>
    </select>
    <label for="card">Card token</label>
    <input id="card" name="card" value="tok_visa" data-test="card">
    <button type="submit" data-test="pay">Pay</button>
  </form>
  <output data-test="result" aria-live="polite"></output>
</main>
<script>
  const form = document.querySelector("[data-test=checkout]");
  const result = document.querySelector("[data-test=result]");
  async function post(path, body) {
    const response = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    return response.json();
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const created = await post("/payments", { amount: Number(data.get("amount")), currency: data.get("currency") });
    if (created.error) { result.textContent = created.error.message; return; }
    const authorized = await post("/payments/" + created.id + "/authorize", { card: data.get("card") });
    if (authorized.status !== "authorized") { result.textContent = "The card was refused: " + (authorized.failure ?? authorized.error.message) + "."; return; }
    const captured = await post("/payments/" + created.id + "/capture", {});
    result.textContent = "Paid: " + captured.id + ", " + captured.captured + " cents captured.";
  });
</script>
</body>
</html>
`;
