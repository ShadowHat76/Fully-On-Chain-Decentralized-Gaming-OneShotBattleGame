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
describe("\n\n[1st Describe Block] Attach to Contract", function () {

    it("Should attach with no issues", async function () {
        try {
            const contractName = "OneShotBattleGame";
            const existingAddress = "0xFB54d783108CF1855258028b41B4212dF224AA28"; // Deployed contract address | Change if needed.

            const BattleGameFactory = await ethers.getContractFactory(contractName); //Get contractFactory for ABI
            gameContract = BattleGameFactory.attach(existingAddress); //Ethers has an attach function to attach to that instance.
                                                                        //Note: This will ASSUME the attached contracts functions based on the ABI.

            console.log("Contract attached at:", gameContract.address);
        }
        catch(e) {
            console.slog("Error in Contract Attachment")
            console.error(e)
        }
        
    });

    it("Should prepare to catch events with no issues", async function () {
        try {

            gameContract.on("PlayerJoined", (player, slot) => {
                console.info("[EVENT] PlayerJoined event detected.");
                console.info(slot);
                console.info(Date.now());
                return;
            });

            gameContract.on("PhaseChanged", (newPhase) => {
                console.info("[EVENT] PhaseChanged event detected. Currently " + newPhase);
                switch (newPhase) {
                    case 0:
                        console.info("Phase: Joining");
                        console.info(Date.now())

                        break;

                    case 1:
                        console.info("Phase: Committing");
                        console.info(Date.now())

                        break;

                    case 2:
                        console.info("Phase: Shooting");
                        console.info(Date.now())

                        break;

                    case 3:
                        console.info("Phase: Revealing");
                        console.info(Date.now())

                        break;

                    case 4:
                        console.info("Phase: Ended");
                        console.info(Date.now())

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