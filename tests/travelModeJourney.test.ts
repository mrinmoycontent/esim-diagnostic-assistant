import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_TRAVEL_TRIP_DETAILS,
  generatePersonalizedSetupGuide,
  generateReturningHomeGuide,
  getArrivalChecklistItems,
  getDisplayModelName,
  getDurationLabel,
  getPreDepartureChecklistItems,
  getTravelTroubleshootingScenarios,
} from '../src/data/travelModeData';
import { isTravelTripReady } from '../src/components/travel/TravelModeDashboard';
import { TravelTripDetails } from '../src/types';

test('Initial EMPTY_TRAVEL_TRIP_DETAILS has no assumed Australia, Japan, or iPhone defaults', () => {
  assert.equal(EMPTY_TRAVEL_TRIP_DETAILS.homeCountryCode, '');
  assert.equal(EMPTY_TRAVEL_TRIP_DETAILS.destinationCountryCode, '');
  assert.equal(EMPTY_TRAVEL_TRIP_DETAILS.os, '');
  assert.equal(EMPTY_TRAVEL_TRIP_DETAILS.deviceBrand, '');
  assert.equal(EMPTY_TRAVEL_TRIP_DETAILS.deviceModel, '');
  assert.equal(EMPTY_TRAVEL_TRIP_DETAILS.connectionMethod, '');
  assert.equal(EMPTY_TRAVEL_TRIP_DETAILS.duration, '');
  assert.equal(getDisplayModelName(EMPTY_TRAVEL_TRIP_DETAILS), 'Phone not selected');
  assert.equal(getDurationLabel(EMPTY_TRAVEL_TRIP_DETAILS.duration), 'Optional / Not set');
  assert.equal(isTravelTripReady(EMPTY_TRAVEL_TRIP_DETAILS), false);
});

test('India to Japan Separate Travel eSIM trip generates tailored iPhone/Android steps with safety warnings', () => {
  const trip: TravelTripDetails = {
    homeCountryCode: 'IN',
    destinationCountryCode: 'JP',
    deviceBrand: 'apple',
    deviceModel: 'iPhone 15 Pro / 15 Pro Max',
    os: 'ios',
    duration: '1-2_weeks',
    hasTravelEsim: 'yes',
    travelProviderId: 'ubigi',
    connectionMethod: 'travel_esim',
  };

  assert.equal(isTravelTripReady(trip), true);

  const phaseA = getPreDepartureChecklistItems(trip);
  assert.ok(JSON.stringify(phaseA).includes('Japan'));

  const setup = generatePersonalizedSetupGuide(trip);
  assert.equal(setup.length, 8);
  assert.ok(JSON.stringify(setup).includes('India'));
  assert.ok(JSON.stringify(setup).includes('Japan'));
  assert.ok(JSON.stringify(setup).includes('Ubigi'));

  const arrival = getArrivalChecklistItems(trip.os, trip.deviceBrand, trip);
  assert.equal(arrival.length, 6);
  assert.ok(JSON.stringify(arrival).includes('Data Roaming'));

  const returning = generateReturningHomeGuide(trip);
  assert.ok(returning.length >= 3);
  assert.ok(JSON.stringify(returning).includes('India'));
});

test('Android home-carrier international roaming generates separate carrier-roaming guidance without travel eSIM steps', () => {
  const roamingTrip: TravelTripDetails = {
    homeCountryCode: 'US',
    destinationCountryCode: 'GB',
    deviceBrand: 'samsung',
    deviceModel: 'Galaxy S24',
    os: 'android',
    duration: '',
    hasTravelEsim: '',
    connectionMethod: 'carrier_roaming',
  };

  assert.equal(isTravelTripReady(roamingTrip), true);

  const phaseA = getPreDepartureChecklistItems(roamingTrip);
  assert.ok(phaseA.some((i) => /roaming eligibility/i.test(i.title)));
  assert.ok(phaseA.some((i) => /Carrier unlock not required/i.test(i.title)));

  const setup = generatePersonalizedSetupGuide(roamingTrip);
  assert.ok(setup.some((s) => /United States/i.test(s.summary) || /United Kingdom/i.test(s.summary)));
  assert.ok(!setup.some((s) => /Install your travel eSIM on stable home Wi-Fi/i.test(s.title)));

  const arrival = getArrivalChecklistItems(roamingTrip.os, roamingTrip.deviceBrand, roamingTrip);
  assert.ok(arrival.some((i) => /Home SIM line is ON/i.test(i.title)));
  assert.ok(arrival.some((i) => /Set Home SIM Data Roaming/i.test(i.title)));

  const returning = generateReturningHomeGuide(roamingTrip);
  assert.ok(returning.some((s) => /United States/i.test(s.title)));

  const scenarios = getTravelTroubleshootingScenarios(roamingTrip);
  assert.ok(scenarios.length >= 5);
});
