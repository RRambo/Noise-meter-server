import { act, fireEvent, render, screen } from '@testing-library/react';
import App from './App';
import { dataAPI, locationAPI } from './services/api';
import { playAlertSound } from './utils/audioUtils';

jest.mock('./services/api', () => ({
  dataAPI: { getById: jest.fn(), getByRoom: jest.fn(), getDailySummary: jest.fn() },
  locationAPI: { getAll: jest.fn(), create: jest.fn(), setChosen: jest.fn(), updateThreshold: jest.fn(), delete: jest.fn() }
}));
jest.mock('./utils/audioUtils', () => ({ playAlertSound: jest.fn() }));
jest.mock('./components/NoiseAnalytics', () => () => null);

const sensorSays = (level) => dataAPI.getById.mockImplementation(async () => ({ data: { sound_level: level } }));
const seconds = async (n) => {
  for (let i = 0; i < n; i++) {
    await act(async () => { jest.advanceTimersByTime(1000); });
  }
};
const alerts = () => JSON.parse(sessionStorage.getItem('alertHistory'));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  sessionStorage.clear();
  locationAPI.getAll.mockResolvedValue({
    data: { locations: [{ id: 1, name: 'Playroom', chosen: false, threshold: 75 }, { id: 2, name: 'Nap room', chosen: true, threshold: 55 }] }
  });
  locationAPI.create.mockResolvedValue({});
  sensorSays(48);
});

afterEach(() => jest.useRealTimers());

test('warns when a reading goes over the limit of the room', async () => {
  render(<App />);
  await seconds(10);
  expect(alerts()).toHaveLength(0);

  sensorSays(60);
  await seconds(7);
  expect(alerts()).toEqual([expect.objectContaining({ roomName: 'Nap room', noiseLevel: 60, threshold: 55 })]);
  expect(playAlertSound).toHaveBeenCalledTimes(1);
});

test('stays quiet for three minutes, then warns again if the room is still loud', async () => {
  sensorSays(60);
  render(<App />);
  await seconds(170);
  expect(alerts()).toHaveLength(1);

  await seconds(20);
  expect(alerts()).toHaveLength(2);
});

test('waits for the room and its limit before it compares anything', async () => {
  let answer;
  locationAPI.getAll.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
  sensorSays(80);
  render(<App />);
  await seconds(10);
  expect(alerts()).toHaveLength(0);

  await act(async () => answer({ data: { locations: [{ id: 1, name: 'Playroom', chosen: true, threshold: 85 }] } }));
  await seconds(10);
  expect(alerts()).toHaveLength(0);
});

test('leaves the saved limit of a room alone when the page opens', async () => {
  render(<App />);
  await seconds(1);
  expect(locationAPI.updateThreshold).not.toHaveBeenCalled();
});

test('starts a new room with the limit shown on the page', async () => {
  const { container } = render(<App />);
  await seconds(1);
  fireEvent.change(container.querySelector('form input'), { target: { value: 'Gym' } });
  await act(async () => { fireEvent.submit(container.querySelector('form')); });
  expect(locationAPI.create).toHaveBeenCalledWith('Gym', 55);
});

test.each([['let go', 'pointerUp'], ['moved with the keys', 'keyUp']])('saves the limit once when the slider is %s', async (_, event) => {
  render(<App />);
  await seconds(1);
  const slider = screen.getByRole('slider');
  fireEvent.change(slider, { target: { value: '65' } });
  expect(locationAPI.updateThreshold).not.toHaveBeenCalled();

  await act(async () => { fireEvent[event](slider); });
  await act(async () => { fireEvent[event](slider); });
  expect(locationAPI.updateThreshold.mock.calls).toEqual([[2, 65]]);
});
