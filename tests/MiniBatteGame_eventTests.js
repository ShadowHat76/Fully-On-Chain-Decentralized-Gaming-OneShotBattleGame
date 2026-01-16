const { expect, assert } = require("chai");
const { ethers } = require("ethers");

// ---------------- Console Log Helper ----------------

console.slog = function (data) {
    console.log("          " + data);
    //To suppress logs, comment out the above line.
}
//console.slog stands for Console *Suppressable* Logs
//This helper function allows running the tests without verbose logging.

// ---------------- Global Variables ----------------

let gameContract; //Global Access to the contract
let playerA;
let playerB;
// ---------------- Test Suite ----------------
describe("\n\n[1st Describe Block] Deployment of Contract", function () {

    it("Should deploy with no issues", async function () {
        try {

            let contractName = "OneShotBattleGame"
            const BattleGameFactory = await ethers.getContractFactory(contractName);//This gets the contract details from within remix.
            //Deploying the Game Contract

            gameContract = await BattleGameFactory.deploy(); //The Contract is now interactable with gameContract
            await gameContract.deployed();

            console.slog("Contract deployed at: " + gameContract.address)
        }
        catch(e) {
            console.slog("Error in Contract Attachment")
            console.error(e)
        }

    })

    it("Should catch events with no issues", async function () {
        try {

            gameContract.on("PlayerJoined", (player, slot) => {
                console.info("[EVENT] PlayerJoined event detected.");
                console.info(slot);
                return;
            });

            gameContract.on("PhaseChanged", (newPhase) => {
                console.info("[EVENT] PhaseChanged event detected. Currently " + newPhase);
                switch (newPhase) {
                    case 0:
                    console.info("Phase: Joining");

                    break;

                    case 1:
                    console.info("Phase: Committing");

                    break;

                    case 2:
                    console.info("Phase: Shooting");

                    break;

                    case 3:                   
                    console.info("Phase: Revealing");

                    break;

                    case 4:
                    console.info("Phase: Ended");

                    break;
                }
            });

            gameContract.on("Committed", () => {
                console.info("[EVENT] Committed event detected.");
                return;
            });

            gameContract.on("Shot", () => {
                console.info("[EVENT] Shot fired.");
            });

            gameContract.on("Revealed", () => {
                console.info("[EVENT] Revealed event detected.");
            });

            gameContract.on("GameResult", (winner, isDraw, reason) => {
                console.info("[EVENT] GameResult event detected.");
                console.info(winner + " has won!");
            });

            gameContract.on("GameReset", (initiator) => {
                console.info("[EVENT] GameReset event detected.");
                console.info("GameReset by" + initiator);
            });

            gameContract.on("RequestReset", (initiator, desiresReset) => {
                console.info("[EVENT] RequestReset event detected.");
                console.info("Player [ " + initiator + " ] has toggled Request Recommit!\n" + desiresReset);
            });
        }
        catch(e) {
            console.slog("Error in Catching Events");
            console.error(e);
        }
    });
});