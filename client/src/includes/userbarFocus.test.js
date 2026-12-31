import { Userbar } from './userbar';

describe('Userbar keyboard focus during transitions', () => {
  let root;
  let trigger;
  let items;
  let outside;

  const press = (key) => {
    root.activeElement.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
  };

  const omitNextRelatedTarget = () => {
    // jsdom reports a frame or document as the related target. A browser
    // transferring focus into a different document can omit this field.
    root.addEventListener(
      'focusout',
      (event) => {
        Object.defineProperty(event, 'relatedTarget', { value: null });
      },
      { capture: true, once: true },
    );
  };

  beforeAll(() => {
    customElements.define('wagtail-userbar', Userbar);
  });

  beforeEach(() => {
    jest.useFakeTimers();
    document.body.innerHTML = `
      <template id="wagtail-userbar-template">
        <div data-wagtail-userbar>
          <div class="w-userbar-nav">
            <button data-wagtail-userbar-trigger aria-expanded="false">Menu</button>
            <ul role="menu">
              <li><button role="menuitem">Edit</button></li>
              <li><button role="menuitem">Add</button></li>
              <li><button role="menuitem">Checks</button></li>
            </ul>
          </div>
        </div>
      </template>
      <button id="next">Continue</button>
    `;
    const userbar = document.createElement('wagtail-userbar');
    jest.spyOn(userbar, 'onWindowLoad').mockResolvedValue();
    document.body.appendChild(userbar);
    root = userbar.shadowRoot;
    trigger = root.querySelector('[data-wagtail-userbar-trigger]');
    items = root.querySelectorAll('[role="menuitem"]');
    outside = document.getElementById('next');
    trigger.focus();
    trigger.click();
  });

  afterEach(() => {
    document.body.replaceChildren();
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('keeps the scroll container out of the tab order while opening', () => {
    const list = root.querySelector('[role="menu"]');
    expect(list.getAttribute('tabindex')).toBe('-1');
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[0]);
    expect(list.getAttribute('tabindex')).toBe('-1');
  });

  it.each([50, 350])('keeps focus outside after leaving at %i ms', (time) => {
    jest.advanceTimersByTime(time);
    outside.focus();
    jest.runAllTimers();
    expect(document.activeElement).toBe(outside);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect([...items].every((item) => item.tabIndex === -1)).toBe(true);
  });

  it.each([50, 350, 550])(
    'closes when Tab moves into an iframe after %i ms',
    (time) => {
      jest.advanceTimersByTime(time);
      const frame = document.createElement('iframe');
      document.body.appendChild(frame);

      omitNextRelatedTarget();
      press('Tab');
      frame.focus();
      jest.runAllTimers();

      expect(document.activeElement).toBe(frame);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect([...items].every((item) => item.tabIndex === -1)).toBe(true);
    },
  );

  it('closes on Tab when the browser has yet to focus the destination', () => {
    omitNextRelatedTarget();
    press('Tab');
    trigger.blur();
    jest.runAllTimers();
    expect(document.activeElement).toBe(document.body);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect([...items].every((item) => item.tabIndex === -1)).toBe(true);
  });

  it('keeps the menu open on a null target without an iframe transfer', () => {
    press('Tab');
    trigger.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[0]);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });

  it('does not undo Escape while the menu is opening', () => {
    press('Escape');
    jest.runAllTimers();
    expect(root.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect([...items].every((item) => item.tabIndex === -1)).toBe(true);
  });

  it('does not take focus back after Escape and Tab', () => {
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[0]);
    press('Escape');
    outside.focus();
    jest.runAllTimers();
    expect(document.activeElement).toBe(outside);
  });

  it('uses both presses when moving quickly between items', () => {
    jest.runAllTimers();
    press('ArrowDown');
    press('ArrowDown');
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[2]);
    press('ArrowDown');
    press('ArrowUp');
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[2]);
  });

  it('preserves entry, wraparound, and Escape after reopening', () => {
    trigger.click();
    trigger.click();
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[0]);
    press('ArrowUp');
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[2]);
    press('Escape');
    jest.runAllTimers();
    expect(root.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps the first item out of the tab order until it receives focus', () => {
    jest.advanceTimersByTime(350);
    expect(root.activeElement).toBe(trigger);
    expect([...items].every((item) => item.tabIndex === -1)).toBe(true);

    jest.runAllTimers();
    expect(root.activeElement).toBe(items[0]);
    expect(items[0].tabIndex).toBe(0);
  });
});
