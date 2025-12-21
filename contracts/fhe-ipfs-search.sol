pragma solidity ^0.8.24;

import { FHE, euint32, externalEuint32 } from "@fhevm/solidity/lib/FHE.sol";
import { ZamaEthereumConfig } from "@fhevm/solidity/config/ZamaConfig.sol";

contract FHEIPFSSearch is ZamaEthereumConfig {
    
    struct EncryptedContent {
        string ipfsHash;                 
        euint32 encryptedKeywords;       
        uint256 timestamp;               
        address owner;                   
        bool isPublic;                   
        uint32 decryptedKeywords;        
        bool isVerified;                 
    }
    
    mapping(string => EncryptedContent) public encryptedContents;
    string[] public contentIds;
    
    event ContentAdded(string indexed contentId, address indexed owner);
    event DecryptionVerified(string indexed contentId, uint32 decryptedKeywords);
    
    constructor() ZamaEthereumConfig() {
    }
    
    function addEncryptedContent(
        string calldata contentId,
        string calldata ipfsHash,
        externalEuint32 encryptedKeywords,
        bytes calldata inputProof,
        bool isPublic
    ) external {
        require(bytes(encryptedContents[contentId].ipfsHash).length == 0, "Content already exists");
        
        require(FHE.isInitialized(FHE.fromExternal(encryptedKeywords, inputProof)), "Invalid encrypted input");
        
        encryptedContents[contentId] = EncryptedContent({
            ipfsHash: ipfsHash,
            encryptedKeywords: FHE.fromExternal(encryptedKeywords, inputProof),
            timestamp: block.timestamp,
            owner: msg.sender,
            isPublic: isPublic,
            decryptedKeywords: 0,
            isVerified: false
        });
        
        FHE.allowThis(encryptedContents[contentId].encryptedKeywords);
        
        if (isPublic) {
            FHE.makePubliclyDecryptable(encryptedContents[contentId].encryptedKeywords);
        }
        
        contentIds.push(contentId);
        
        emit ContentAdded(contentId, msg.sender);
    }
    
    function verifyDecryption(
        string calldata contentId, 
        bytes memory abiEncodedClearKeywords,
        bytes memory decryptionProof
    ) external {
        require(bytes(encryptedContents[contentId].ipfsHash).length > 0, "Content does not exist");
        require(!encryptedContents[contentId].isVerified, "Content already verified");
        
        bytes32[] memory cts = new bytes32[](1);
        cts[0] = FHE.toBytes32(encryptedContents[contentId].encryptedKeywords);
        
        FHE.checkSignatures(cts, abiEncodedClearKeywords, decryptionProof);
        
        uint32 decodedKeywords = abi.decode(abiEncodedClearKeywords, (uint32));
        
        encryptedContents[contentId].decryptedKeywords = decodedKeywords;
        encryptedContents[contentId].isVerified = true;
        
        emit DecryptionVerified(contentId, decodedKeywords);
    }
    
    function getEncryptedKeywords(string calldata contentId) external view returns (euint32) {
        require(bytes(encryptedContents[contentId].ipfsHash).length > 0, "Content does not exist");
        return encryptedContents[contentId].encryptedKeywords;
    }
    
    function getContentDetails(string calldata contentId) external view returns (
        string memory ipfsHash,
        uint256 timestamp,
        address owner,
        bool isPublic,
        bool isVerified,
        uint32 decryptedKeywords
    ) {
        require(bytes(encryptedContents[contentId].ipfsHash).length > 0, "Content does not exist");
        EncryptedContent storage content = encryptedContents[contentId];
        
        return (
            content.ipfsHash,
            content.timestamp,
            content.owner,
            content.isPublic,
            content.isVerified,
            content.decryptedKeywords
        );
    }
    
    function getAllContentIds() external view returns (string[] memory) {
        return contentIds;
    }
    
    function isAvailable() public pure returns (bool) {
        return true;
    }
}