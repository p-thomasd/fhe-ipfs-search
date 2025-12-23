# Private IPFS Content Discovery

Discover and index encrypted files on the InterPlanetary File System (IPFS) with enhanced privacy through our innovative solution powered by **Zama's Fully Homomorphic Encryption (FHE) technology**. This project enables users to search for content without revealing their search queries or the actual content being searched, ensuring confidentiality and data protection at every step.

## Problem Statement

In today’s digital landscape, privacy concerns are paramount. While IPFS offers a decentralized file storage solution, the ability to freely search through this data can expose sensitive information. Users may hesitate to use IPFS for personal or confidential files due to the risk of their search terms being visible to servers or other users. This creates a barrier to accessing the wealth of information available on IPFS securely.

## The FHE Solution

Our project tackles the privacy issues associated with searching on IPFS by implementing **Fully Homomorphic Encryption**. With Zama's powerful open-source libraries like **Concrete** and **TFHE-rs**, we provide a framework where queries are processed in an encrypted form, shielding them from server-side visibility. This means that even though users can retrieve relevant files based on their search terms, neither the search terms nor the files themselves are exposed during the process. This innovative approach allows for secure, private discovery of content stored on IPFS.

## Key Features

- **Encrypted Index Construction:** Enhance privacy through the construction of an encrypted index for documents stored on IPFS.
- **FHE Fuzzy Search Algorithm:** Utilize advanced fuzzy search capabilities that allow for flexible query matching without sacrificing privacy.
- **Privacy-Preserving Result Ranking:** Ensure that users receive relevant results while maintaining confidentiality in the ranking process.
- **Secure Metadata Extraction:** Safely extract and manage metadata without exposing the underlying content or queries.

## Technology Stack

- **Zama SDK:** Leverage **Concrete** or **TFHE-rs** for confidential computing.
- **Node.js**: JavaScript runtime for building scalable applications.
- **Hardhat** or **Foundry**: Ethereum development environment for smart contract deployment.
- **IPFS**: Protocol for storing and sharing data in a distributed file system.

## Directory Structure

Here's a simplified view of the project's directory structure:
fhe-ipfs-search/
├── contracts/
│   └── FHE_IPFS_Search.sol
├── src/
│   ├── index.js
│   ├── fuzzySearch.js
│   └── metadata.js
├── test/
│   └── search.test.js
├── package.json
└── README.md

## Installation Guide

To set up the project on your local machine, follow these steps (assuming you have Node.js pre-installed):

1. Open your terminal and navigate to the project directory.
2. Run the following command to install necessary dependencies:bash
   npm install
   This will fetch and install the required Zama FHE libraries along with other dependencies specified in the `package.json`.

**Note:** Do not `git clone` this repository; rather, download the project files manually.

## Build & Run Guide

To compile, test, and run the project, execute the following commands in your terminal:

1. **Compile the smart contracts:**bash
   npx hardhat compile

2. **Run the tests to ensure everything is functioning correctly:**bash
   npx hardhat test

3. **Start the server to make the search service available:**bash
   node src/index.js

## Example Usage

Here is a sample code snippet demonstrating how to perform a fuzzy search using the FHE capabilities:javascript
const FHE_IPFS_Search = require('./src/fuzzySearch');

// Example search term that maintains user privacy
const userSearchTerm = "sample document";

// Perform the encrypted search
const results = await FHE_IPFS_Search.fuzzySearch(userSearchTerm);

console.log("Search Results:", results);

This code illustrates the seamless integration of Zama's FHE technology while allowing users to query IPFS files securely.

## Acknowledgements

### Powered by Zama

We extend our heartfelt gratitude to the Zama team for their groundbreaking work in the field of Fully Homomorphic Encryption. Their open-source tools empower us to build confidential applications that push the boundaries of privacy and security in the blockchain ecosystem. Thank you for making this innovative project possible!