import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  appId: 'warming-hut',
  title: 'Warming Hut — Cold-Stress Dispatch',
  scenes: [
    {
      id: 'step-1',
      say: ['After a winter storm, crews work outdoors for ten hours in biting wind.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await page.getByTestId('thermometer-wall').waitFor();
      },
    },
    {
      id: 'step-2',
      say: ['Warming Hut puts every crew on a timber wall of mercury thermometers beside the hut stove.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-3',
      say: ['Each tube shows minutes left before the next required warm-up break, calculated from wind chill.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-4',
      say: ['Hanging job tags scale with duration; a warm-up knot marks jobs that span a full work block.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-5',
      say: ['Blocked aerial jobs sit on the held rail with a dark band and the exact hour gusts clear.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-6',
      say: ['Switch to the Slack lens to see which jobs risk missing their latest-by deadline.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Slack/ }));
      },
    },
    {
      id: 'step-7',
      say: ['Switch back to Cold budget and click a crew in the Today panel who is within fifteen minutes of a warm-up.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Cold budget/ }));
        await h.click(page.getByRole('button', { name: /within 15 min of warm-up/ }).first());
      },
    },
    {
      id: 'step-8',
      say: ['The thermometer mercury and the Today panel always agree.'],
      run: async (h) => {
      },
    },
    {
      id: 'step-9',
      say: ['Toggle to the Supervisor view to highlight co-signed overrides.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('radio', { name: 'Supervisor' }));
      },
    },
    {
      id: 'step-10',
      say: ['Open the Hut board to inspect blocked aerial jobs and test the override rule.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('link', { name: 'Hut board' }));
        await page.getByRole('heading', { name: 'Hut board' }).waitFor();
      },
    },
    {
      id: 'step-11',
      say: ['An override without a thirty-character reason is refused on the spot.'],
      run: async (h) => {
        const page = h.page;
        await h.fill(page.getByLabel(/Override reason/), 'Short reason');
        await h.click(page.getByRole('button', { name: 'Record co-signed override' }));
      },
    },
    {
      id: 'step-12',
      say: ['With a full justification and a separate duty supervisor co-signing, the override is recorded.'],
      run: async (h) => {
        const page = h.page;
        await page
          .getByLabel(/Override reason/)
          .fill('Critical feeder splice; on-site handheld anemometer reads 30 km/h in sheltered valley.');
        await h.click(page.getByRole('button', { name: 'Record co-signed override' }));
      },
    },
    {
      id: 'step-13',
      say: ['Open the Stove log to record a warm-up break and reset a crew’s cold budget.'],
      run: async (h) => {
        const page = h.page;
        await h.click(page.getByRole('link', { name: 'Stove log' }));
        await page.getByRole('heading', { name: 'Stove log' }).waitFor();
      },
    },
    {
      id: 'step-14',
      say: ['Warming Hut keeps dispatch fast and cold-stress limits impossible to forget.'],
      run: async (h) => {
      },
    },
  ],
};
