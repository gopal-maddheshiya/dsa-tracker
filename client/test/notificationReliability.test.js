import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const clientRoot = path.resolve(__dirname, '..');

async function testWebPushBehavior() {
  console.log('--- Testing Web Push Reliability & Navigation ---');

  const originalWindow = globalThis.window;
  const originalNotification = globalThis.Notification;

  let pushedUrl = null;
  let dispatchedEvents = [];
  let windowFocused = false;
  let closed = false;
  let createdNotifications = [];

  class MockPopStateEvent {
    constructor(type) {
      this.type = type;
    }
  }

  class MockNotification {
    constructor(title, options) {
      this.title = title;
      this.options = options;
      this.onclick = null;
      createdNotifications.push(this);
    }
    close() {
      closed = true;
    }
    static permission = 'granted';
    static async requestPermission() {
      return 'granted';
    }
  }

  globalThis.window = {
    Notification: MockNotification,
    PopStateEvent: MockPopStateEvent,
    location: { pathname: '/dashboard', href: 'http://localhost/dashboard' },
    history: {
      pushState: (_state, _title, url) => {
        pushedUrl = url;
      },
    },
    dispatchEvent: (evt) => {
      dispatchedEvents.push(evt.type);
    },
    focus: () => {
      windowFocused = true;
    },
  };
  globalThis.Notification = MockNotification;

  try {
    const { webPush } = await import('../src/lib/webPush.js');
    assert.strictEqual(webPush.isSupported(), true);
    assert.strictEqual(webPush.getPermission(), 'granted');

    const sent = await webPush.sendTestNotification();
    assert.strictEqual(sent, true);
    assert.strictEqual(createdNotifications.length, 1);
    assert.strictEqual(typeof createdNotifications[0].onclick, 'function');

    // Simulate clicking fallback desktop notification
    createdNotifications[0].onclick();
    assert.strictEqual(windowFocused, true);
    assert.strictEqual(pushedUrl, '/revision');
    assert.ok(dispatchedEvents.includes('popstate'));
    assert.strictEqual(closed, true);

    // Denied permission must return false without throwing
    MockNotification.permission = 'denied';
    assert.strictEqual(await webPush.sendNotification({ title: 'Blocked' }), false);
  } finally {
    globalThis.window = originalWindow;
    globalThis.Notification = originalNotification;
  }

  console.log('✓ Web Push fallback click SPA navigation & permission guards verified');
}

function testNotificationReliabilityContracts() {
  console.log('--- Testing Notification Context & Popover Reliability ---');

  const contextCode = fs.readFileSync(
    path.join(clientRoot, 'src/context/NotificationContext.jsx'),
    'utf8'
  );
  const popoverCode = fs.readFileSync(
    path.join(clientRoot, 'src/components/common/NotificationPopover.jsx'),
    'utf8'
  );

  // 1. Background / tab visibility / periodic / open sync hooks
  assert.ok(contextCode.includes("document.addEventListener('visibilitychange', handleVisibilityChange)"));
  assert.ok(contextCode.includes("window.addEventListener('focus', maybeRefresh)"));
  assert.ok(contextCode.includes('navigator.permissions'));
  assert.ok(contextCode.includes('5 * 60 * 1000'));
  assert.ok(contextCode.includes('if (!isOpen) return;'));

  // 2. Both OVERDUE and DUE TODAY push alerts supported once per day
  assert.ok(contextCode.includes("badge === 'DUE TODAY'"));
  assert.ok(contextCode.includes("tag: 'dsa-overdue-alert'"));
  assert.ok(contextCode.includes("tag: 'dsa-due-today-alert'"));

  // 3. Storage bounding & system sync retry contract
  assert.ok(contextCode.includes('.slice(-200)'));
  assert.ok(contextCode.includes("actionLabel: 'Retry Sync'"));
  assert.ok(contextCode.includes("actionType: 'retry'"));

  // 4. Popover handles retry action, test alert feedback, and loading/daily empty states
  assert.ok(popoverCode.includes("if (notification.actionType === 'retry')"));
  assert.ok(popoverCode.includes('refreshNotifications();'));
  assert.ok(popoverCode.includes('handleSendTestAlert'));
  assert.ok(popoverCode.includes('Sample alert sent to your device!'));
  assert.ok(popoverCode.includes('Alert blocked by OS / focus mode'));
  assert.ok(popoverCode.includes('Checking reminders...'));
  assert.ok(popoverCode.includes("activeTab === 'daily'"));

  console.log('✓ NotificationContext & NotificationPopover reliability contracts verified');
}

await testWebPushBehavior();
testNotificationReliabilityContracts();
