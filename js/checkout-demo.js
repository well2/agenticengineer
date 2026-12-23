/* Native controls keep the address without scripts. Only the comparison needs state. */
(() => {
  "use strict";

  const home = document.getElementById("homeDelivery");
  const pickup = document.getElementById("pickup");
  const address = document.getElementById("address");
  const status = document.getElementById("deliveryStatus");
  if (!home || !pickup || !address || !status) return;

  const prompt = status.textContent;
  const firstAddress = address.options[0]?.value;
  let previousAddress;

  function report(state) {
    status.dataset.state = state;
    status.textContent = status.dataset[state] || prompt;
  }

  function onPickup() {
    previousAddress = address.value;
    report("return");
  }

  function onReturn() {
    if (previousAddress === undefined) return;
    // The first option would also survive an accidental reset to the default.
    if (!previousAddress || address.value !== previousAddress) report("fail");
    else report(previousAddress === firstAddress ? "default" : "pass");
    previousAddress = undefined;
  }

  pickup.addEventListener("change", onPickup);
  home.addEventListener("change", onReturn);
  address.addEventListener("change", () => report(address.value === firstAddress ? "default" : "prompt"));
  if (pickup.checked) onPickup();
})();
