# EcoStay Ireland AI Travel Concierge

This project is a final project prototype for H9CEAI: Customer Engagement and Artificial Intelligence.

## Organisation
EcoStay Ireland is a fictional sustainable short-break platform that helps customers choose Irish eco-stays based on budget, location, availability, sustainability score, and weather suitability.

## Agentic Organisation
The five-agent chain is:

1. Researcher - identifies the opportunity
2. Designer - creates the solution concept
3. Maker - builds the prototype
4. Communicator - explains and markets the system
5. Manager - reviews strategy, ethics, handoffs, and operations

Each agent's output becomes the next agent's input.

## Live Data
The prototype fetches package data from a public Google Sheet CSV URL at runtime. A local sample CSV is included only as backup evidence, but `app.js` is configured to fetch the published Google Sheet first.

The prototype also fetches live weather data from Open-Meteo at runtime.

## Deployment
Deploy the folder to GitHub Pages. The submitted URL should be in the format:

`https://username.github.io/ecostay-agentic-concierge/`

## Evidence to Capture
- Screenshot of the live GitHub Pages app
- Screenshot of the Google Sheet
- Screenshot of browser dev tools showing the CSV fetch
- Screenshot of browser dev tools showing the Open-Meteo fetch
- Screenshot of at least one recommendation
- Pipeline transcript showing Researcher -> Designer -> Maker -> Communicator -> Manager handoff


## Published Google Sheet CSV
https://docs.google.com/spreadsheets/d/e/2PACX-1vSKiGbfEKlaMT17bfBYi2g6slqbFnuhbYA4YoQWyhBdscW83OQ5ky9pMZYyEKF77Ppi8RulrGi64SbT/pub?gid=1247693906&single=true&output=csv
