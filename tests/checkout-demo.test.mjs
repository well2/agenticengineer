import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../js/checkout-demo.js', import.meta.url), 'utf8');

function input() {
    const listeners = new Map();
    return {
        addEventListener(event, callback) { listeners.set(event, callback); },
        change() { listeners.get('change')?.(); },
    };
}

function checkout({ restored = false, missing = null } = {}) {
    const home = input();
    const pickup = { ...input(), checked: restored };
    const address = { ...input(), options: [{ value: 'sample-1' }], value: 'sample-1' };
    const status = {
        textContent: 'Pick an address',
        dataset: {
            return: 'Switch back', pass: 'Same address', fail: 'Different address',
            default: 'Try a different address', prompt: 'Switch to pickup',
        },
    };
    const nodes = { homeDelivery: home, pickup, address, deliveryStatus: status };
    const document = { getElementById: (id) => id === missing ? null : nodes[id] };
    runInNewContext(script, { document });
    return { home, pickup, address, status };
}

test('returning to delivery preserves a non-default address and reports the comparison', () => {
    const { home, pickup, address, status } = checkout();
    address.value = 'sample-2';
    address.change();
    pickup.change();
    assert.equal(status.textContent, 'Switch back');
    home.change();
    assert.equal(address.value, 'sample-2');
    assert.equal(status.dataset.state, 'pass');
    assert.equal(status.textContent, 'Same address');
});

test('each new choice clears the earlier result and compares against a new snapshot', () => {
    const { home, pickup, address, status } = checkout();
    home.change();
    assert.equal(status.textContent, 'Pick an address');
    for (const value of ['sample-3', 'sample-2']) {
        address.value = value;
        address.change();
        assert.equal(status.textContent, 'Switch to pickup');
        pickup.change();
        home.change();
        assert.equal(status.dataset.state, 'pass');
    }
});

test('a reset to the first option fails even though the address is nonempty', () => {
    const { home, pickup, address, status } = checkout();
    address.value = 'sample-3';
    pickup.change();
    address.value = 'sample-1';
    home.change();
    assert.equal(status.textContent, 'Different address');
    assert.equal(status.dataset.state, 'fail');
    home.change();
    assert.equal(status.dataset.state, 'fail');
});

test('an empty address cannot validate itself', () => {
    const { home, pickup, address, status } = checkout();
    address.value = '';
    pickup.change();
    home.change();
    assert.equal(status.dataset.state, 'fail');
});

test('a restored pickup selection has a baseline but cannot prove a non-default choice', () => {
    const { home, status } = checkout({ restored: true });
    assert.equal(status.dataset.state, 'return');
    home.change();
    assert.equal(status.dataset.state, 'default');
});

test('a round trip using the first address prompts a meaningful second attempt', () => {
    const { home, pickup, address, status } = checkout();
    pickup.change();
    home.change();
    assert.equal(status.textContent, 'Try a different address');
    address.value = 'sample-2';
    address.change();
    pickup.change();
    home.change();
    assert.equal(status.dataset.state, 'pass');
    address.value = 'sample-1';
    address.change();
    assert.equal(status.dataset.state, 'default');
});

test('an unexpected change from the first address is still a failure', () => {
    const { home, pickup, address, status } = checkout();
    pickup.change();
    address.value = 'sample-3';
    home.change();
    assert.equal(status.dataset.state, 'fail');
});

test('a missing translated hint falls back to the original instructions', () => {
    const { home, pickup, status } = checkout();
    delete status.dataset.default;
    pickup.change();
    home.change();
    assert.equal(status.dataset.state, 'default');
    assert.equal(status.textContent, 'Pick an address');
});

test('partial markup leaves native controls and instructions untouched', () => {
    for (const missing of ['address', 'pickup', 'homeDelivery', 'deliveryStatus']) {
        const { pickup, status } = checkout({ missing });
        pickup.change();
        assert.equal(status.textContent, 'Pick an address');
    }
});
