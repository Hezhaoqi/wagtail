import { Userbar } from './userbar';

describe('Userbar trigger', () => {
  beforeAll(() => {
    customElements.define('wagtail-userbar', Userbar);
  });

  beforeEach(() => {
    jest.useFakeTimers();
    document.body.innerHTML = `
      <template id="wagtail-userbar-template">
        <div data-wagtail-userbar>
          <button data-wagtail-userbar-trigger aria-expanded="false">Menu</button>
          <ul role="menu">
            <li><button role="menuitem">Edit</button></li>
            <li><button role="menuitem">Checks</button></li>
          </ul>
        </div>
      </template>
    `;
  });

  afterEach(() => {
    document.body.replaceChildren();
    jest.useRealTimers();
  });

  it.each([
    ['ArrowDown', 0],
    ['ArrowUp', 1],
  ])('opens the menu with %s and focuses item %i', (key, index) => {
    const userbar = document.createElement('wagtail-userbar');
    // The page checks are independent of the menu's keyboard handling.
    jest.spyOn(userbar, 'onWindowLoad').mockResolvedValue();
    document.body.appendChild(userbar);
    const root = userbar.shadowRoot;
    const trigger = root.querySelector('[data-wagtail-userbar-trigger]');
    const items = root.querySelectorAll('[role="menuitem"]');
    trigger.focus();
    expect(document.activeElement).toBe(userbar);
    expect(root.activeElement).toBe(trigger);

    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });
    trigger.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    jest.runAllTimers();
    expect(root.activeElement).toBe(items[index]);

    items[index].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    jest.runAllTimers();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(root.activeElement).toBe(trigger);
  });
});
