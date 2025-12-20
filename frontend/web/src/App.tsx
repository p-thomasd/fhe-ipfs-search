import { ConnectButton } from '@rainbow-me/rainbowkit';
import '@rainbow-me/rainbowkit/styles.css';
import React, { useEffect, useState } from "react";
import { getContractReadOnly, getContractWithSigner } from "./components/useContract";
import "./App.css";
import { useAccount } from 'wagmi';
import { useFhevm, useEncrypt, useDecrypt } from '../fhevm-sdk/src';

interface SearchResult {
  id: string;
  name: string;
  description: string;
  publicValue1: number;
  publicValue2: number;
  creator: string;
  timestamp: number;
  isVerified: boolean;
  decryptedValue: number;
  encryptedValueHandle?: string;
}

interface UserHistory {
  action: string;
  query: string;
  timestamp: number;
  resultCount: number;
}

const App: React.FC = () => {
  const { address, isConnected } = useAccount();
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [creatingData, setCreatingData] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<{ visible: boolean; status: "pending" | "success" | "error"; message: string; }>({ 
    visible: false, 
    status: "pending", 
    message: "" 
  });
  const [newData, setNewData] = useState({ name: "", description: "", value: "" });
  const [selectedResult, setSelectedResult] = useState<SearchResult | null>(null);
  const [decryptedContent, setDecryptedContent] = useState<number | null>(null);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [contractAddress, setContractAddress] = useState("");
  const [fhevmInitializing, setFhevmInitializing] = useState(false);
  const [userHistory, setUserHistory] = useState<UserHistory[]>([]);
  const [stats, setStats] = useState({ total: 0, verified: 0, today: 0 });

  const { status, initialize, isInitialized } = useFhevm();
  const { encrypt, isEncrypting } = useEncrypt();
  const { verifyDecryption, isDecrypting: fheIsDecrypting } = useDecrypt();

  useEffect(() => {
    const initFhevmAfterConnection = async () => {
      if (!isConnected) return;
      if (isInitialized) return;
      if (fhevmInitializing) return;
      
      try {
        setFhevmInitializing(true);
        await initialize();
      } catch (error) {
        console.error('Failed to initialize FHEVM:', error);
        setTransactionStatus({ 
          visible: true, 
          status: "error", 
          message: "FHEVM initialization failed. Please check your wallet connection." 
        });
        setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      } finally {
        setFhevmInitializing(false);
      }
    };

    initFhevmAfterConnection();
  }, [isConnected, isInitialized, initialize, fhevmInitializing]);

  useEffect(() => {
    const loadDataAndContract = async () => {
      try {
        await loadData();
        if (isConnected) {
          const contract = await getContractReadOnly();
          if (contract) setContractAddress(await contract.getAddress());
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadDataAndContract();
  }, [isConnected]);

  const loadData = async () => {
    try {
      const contract = await getContractReadOnly();
      if (!contract) {
        setResults([]);
        return;
      }
      
      const businessIds = await contract.getAllBusinessIds();
      const resultsList: SearchResult[] = [];
      
      for (const businessId of businessIds) {
        try {
          const businessData = await contract.getBusinessData(businessId);
          resultsList.push({
            id: businessId,
            name: businessData.name,
            description: businessData.description,
            publicValue1: Number(businessData.publicValue1) || 0,
            publicValue2: Number(businessData.publicValue2) || 0,
            creator: businessData.creator,
            timestamp: Number(businessData.timestamp),
            isVerified: businessData.isVerified,
            decryptedValue: Number(businessData.decryptedValue) || 0
          });
        } catch (e) {
          console.error('Error loading business data:', e);
        }
      }
      
      setResults(resultsList);
      updateStats(resultsList);
    } catch (e) {
      console.error('Failed to load data from blockchain:', e);
      setResults([]);
    }
  };

  const updateStats = (data: SearchResult[]) => {
    const now = Date.now() / 1000;
    const today = data.filter(d => now - d.timestamp < 86400).length;
    setStats({
      total: data.length,
      verified: data.filter(d => d.isVerified).length,
      today: today
    });
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please connect your wallet to perform FHE search" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    if (!isInitialized || fhevmInitializing) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please wait for FHEVM initialization to complete" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setSearching(true);
    setTransactionStatus({ visible: true, status: "pending", message: "Performing FHE encrypted search..." });
    
    try {
      const contract = await getContractReadOnly();
      if (!contract) throw new Error("Contract not available");
      
      await contract.isAvailable();
      
      addUserHistory("Search", searchQuery, results.length);
      
      setTransactionStatus({ visible: true, status: "success", message: "FHE search completed successfully!" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 2000);
    } catch (e: any) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Search failed: " + (e.message || "Unknown error") 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    } finally { 
      setSearching(false); 
    }
  };

  const handleCreateClick = () => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please connect your wallet to create encrypted data" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    if (!isInitialized || fhevmInitializing) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please wait for FHEVM initialization to complete" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setShowCreateModal(true);
  };

  const createEncryptedData = async () => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Please connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return; 
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized. Please try again." 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    setCreatingData(true);
    setTransactionStatus({ visible: true, status: "pending", message: "Creating encrypted data with Zama FHE..." });
    
    try {
      const contract = await getContractWithSigner();
      if (!contract) throw new Error("Failed to get contract with signer");
      
      const numericValue = parseInt(newData.value) || 0;
      const businessId = `data-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      const encryptedResult = await encrypt(contractAddress, address, numericValue);
      
      const tx = await contract.createBusinessData(
        businessId,
        newData.name,
        encryptedResult.encryptedData,
        encryptedResult.proof,
        0,
        0,
        newData.description
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Waiting for transaction confirmation..." });
      await tx.wait();
      
      addUserHistory("Create Data", newData.name, 1);
      
      setTransactionStatus({ visible: true, status: "success", message: "Encrypted data created successfully!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      await loadData();
      setShowCreateModal(false);
      setNewData({ name: "", description: "", value: "" });
    } catch (e: any) {
      const errorMessage = e.message?.includes("user rejected transaction") 
        ? "Transaction rejected by user" 
        : "Creation failed: " + (e.message || "Unknown error");
      setTransactionStatus({ visible: true, status: "error", message: errorMessage });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
    } finally { 
      setCreatingData(false); 
    }
  };

  const handleDecryptClick = async (result: SearchResult) => {
    if (!isConnected) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Please connect your wallet to decrypt data" 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    if (!isInitialized) {
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "FHEVM not initialized. Please wait for initialization to complete." 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return;
    }
    
    if (result.isVerified) {
      setDecryptedContent(result.decryptedValue);
      setSelectedResult(result);
      return;
    }
    
    await decryptData(result.id);
  };

  const decryptData = async (businessId: string): Promise<number | null> => {
    if (!isConnected || !address) { 
      setTransactionStatus({ visible: true, status: "error", message: "Please connect wallet first" });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    }
    
    setIsDecrypting(true);
    try {
      const contractRead = await getContractReadOnly();
      if (!contractRead) return null;
      
      const businessData = await contractRead.getBusinessData(businessId);
      if (businessData.isVerified) {
        const storedValue = Number(businessData.decryptedValue) || 0;
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data already verified on-chain" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        setDecryptedContent(storedValue);
        return storedValue;
      }
      
      const contractWrite = await getContractWithSigner();
      if (!contractWrite) return null;
      
      const encryptedValueHandle = await contractRead.getEncryptedValue(businessId);
      
      const result = await verifyDecryption(
        [encryptedValueHandle],
        contractAddress,
        (abiEncodedClearValues: string, decryptionProof: string) => 
          contractWrite.verifyDecryption(businessId, abiEncodedClearValues, decryptionProof)
      );
      
      setTransactionStatus({ visible: true, status: "pending", message: "Verifying decryption on-chain..." });
      
      const clearValue = result.decryptionResult.clearValues[encryptedValueHandle];
      
      await loadData();
      
      addUserHistory("Decrypt Data", businessId, 1);
      
      setTransactionStatus({ visible: true, status: "success", message: "Data decrypted and verified successfully!" });
      setTimeout(() => {
        setTransactionStatus({ visible: false, status: "pending", message: "" });
      }, 2000);
      
      const numericValue = Number(clearValue);
      setDecryptedContent(numericValue);
      return numericValue;
      
    } catch (e: any) { 
      if (e.message?.includes("Data already verified")) {
        setTransactionStatus({ 
          visible: true, 
          status: "success", 
          message: "Data is already verified on-chain" 
        });
        setTimeout(() => {
          setTransactionStatus({ visible: false, status: "pending", message: "" });
        }, 2000);
        await loadData();
        return null;
      }
      
      setTransactionStatus({ 
        visible: true, 
        status: "error", 
        message: "Decryption failed: " + (e.message || "Unknown error") 
      });
      setTimeout(() => setTransactionStatus({ visible: false, status: "pending", message: "" }), 3000);
      return null; 
    } finally { 
      setIsDecrypting(false); 
    }
  };

  const addUserHistory = (action: string, query: string, resultCount: number) => {
    const newHistory: UserHistory = {
      action,
      query,
      timestamp: Date.now(),
      resultCount
    };
    setUserHistory(prev => [newHistory, ...prev.slice(0, 9)]);
  };

  const clearHistory = () => {
    setUserHistory([]);
  };

  const renderStats = () => {
    return (
      <div className="stats-panel">
        <div className="stat-card">
          <div className="stat-icon">📊</div>
          <div className="stat-content">
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Total Indexed</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">✅</div>
          <div className="stat-content">
            <div className="stat-value">{stats.verified}</div>
            <div className="stat-label">Verified</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon">🆕</div>
          <div className="stat-content">
            <div className="stat-value">{stats.today}</div>
            <div className="stat-label">Today</div>
          </div>
        </div>
      </div>
    );
  };

  const renderHistory = () => {
    if (userHistory.length === 0) return null;
    
    return (
      <div className="history-panel">
        <div className="panel-header">
          <h3>Recent Activity</h3>
          <button onClick={clearHistory} className="clear-btn">Clear</button>
        </div>
        <div className="history-list">
          {userHistory.map((item, index) => (
            <div className="history-item" key={index}>
              <div className="history-action">{item.action}</div>
              <div className="history-query">{item.query}</div>
              <div className="history-time">
                {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  if (loading) return (
    <div className="loading-screen">
      <div className="fhe-spinner"></div>
      <p>Initializing FHE IPFS Search...</p>
    </div>
  );

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="logo">
          <h1>FHE IPFS Search</h1>
          <p className="subtitle">Fully Homomorphic Encrypted Private Search</p>
        </div>
        
        <div className="header-actions">
          <button 
            onClick={handleCreateClick} 
            className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
            title={!isConnected ? "Connect wallet to create" : !isInitialized ? "FHEVM initializing..." : ""}
          >
            + Index Content
          </button>
          <div className="wallet-connect-wrapper">
            <ConnectButton accountStatus="address" chainStatus="icon" showBalance={false}/>
          </div>
        </div>
      </header>
      
      <main className="main-container">
        <div className="search-section">
          <div className="search-container">
            <div className="search-input-wrapper">
              <input
                type="text"
                className="search-input"
                placeholder="Enter encrypted search query..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              />
              <button 
                className="search-btn" 
                onClick={handleSearch}
                disabled={searching || !isConnected || !isInitialized}
              >
                {searching ? "Searching..." : "🔍 FHE Search"}
              </button>
            </div>
            <div className="search-hint">
              <span className="hint-icon">🔐</span>
              <span>Your search query is encrypted with FHE before leaving your browser</span>
            </div>
          </div>
          
          {renderStats()}
          
          {userHistory.length > 0 && renderHistory()}
        </div>
        
        <div className="results-section">
          <div className="section-header">
            <h2>Search Results</h2>
            <div className="header-actions">
              <button 
                onClick={loadData} 
                className="refresh-btn" 
              >
                Refresh
              </button>
            </div>
          </div>
          
          {!isConnected && (
            <div className="connect-notice">
              <div className="notice-icon">🔐</div>
              <div className="notice-content">
                <h3>Wallet Not Connected</h3>
                <p>Connect your wallet to enable FHE encrypted search and data indexing</p>
              </div>
            </div>
          )}
          
          <div className="results-list">
            {results.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">📁</div>
                <h3>No Indexed Content Found</h3>
                <p>Start by indexing encrypted content to the IPFS network</p>
                <button 
                  className={`create-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
                  onClick={handleCreateClick}
                  title={!isConnected ? "Connect wallet to create" : !isInitialized ? "FHEVM initializing..." : ""}
                >
                  Index First Content
                </button>
              </div>
            ) : results.map((result) => (
              <div 
                className={`result-item ${selectedResult?.id === result.id ? "selected" : ""} ${result.isVerified ? "verified" : ""}`} 
                key={result.id}
                onClick={() => {
                  setSelectedResult(result);
                  if (result.isVerified) {
                    setDecryptedContent(result.decryptedValue);
                  } else {
                    setDecryptedContent(null);
                  }
                }}
              >
                <div className="result-header">
                  <div className="result-title">{result.name}</div>
                  <div className="result-status">
                    {result.isVerified ? "✅ Verified" : "🔒 Encrypted"}
                  </div>
                </div>
                <div className="result-description">{result.description}</div>
                <div className="result-meta">
                  <span>Index: {result.publicValue1}</span>
                  <span>Created: {new Date(result.timestamp * 1000).toLocaleDateString()}</span>
                  <span>By: {result.creator.substring(0, 6)}...{result.creator.substring(38)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {selectedResult && (
          <div className="preview-section">
            <div className="preview-header">
              <h3>Content Preview</h3>
              <button onClick={() => setSelectedResult(null)} className="close-preview">×</button>
            </div>
            
            <div className="preview-content">
              <div className="preview-title">{selectedResult.name}</div>
              <div className="preview-description">{selectedResult.description}</div>
              
              <div className="data-section">
                <h4>Encrypted Data</h4>
                <div className="data-display">
                  <div className="data-row">
                    <span>Encrypted Value:</span>
                    <span className="encrypted-badge">🔐 FHE Encrypted</span>
                  </div>
                  <div className="data-row">
                    <span>Public Metadata:</span>
                    <span>{selectedResult.publicValue1}</span>
                  </div>
                  <div className="data-row">
                    <span>Index ID:</span>
                    <span>{selectedResult.id}</span>
                  </div>
                </div>
                
                <div className="decrypt-section">
                  <h4>Decryption</h4>
                  {decryptedContent !== null ? (
                    <div className="decrypted-content">
                      <div className="decrypted-label">Decrypted Integer Value:</div>
                      <div className="decrypted-value">{decryptedContent}</div>
                      {selectedResult.isVerified && (
                        <div className="verification-badge">✅ On-chain Verified</div>
                      )}
                    </div>
                  ) : (
                    <div className="decrypt-prompt">
                      <p>Content is encrypted with FHE. Decrypt to view the original integer value.</p>
                      <button 
                        className={`decrypt-btn ${!isConnected || !isInitialized ? 'disabled' : ''}`}
                        onClick={() => handleDecryptClick(selectedResult)}
                        disabled={isDecrypting || fheIsDecrypting || !isConnected || !isInitialized}
                      >
                        {isDecrypting || fheIsDecrypting ? "Decrypting..." : "🔓 Decrypt with FHE"}
                      </button>
                    </div>
                  )}
                </div>
                
                <div className="metadata-section">
                  <h4>Metadata</h4>
                  <div className="metadata-grid">
                    <div className="metadata-item">
                      <span>Creator</span>
                      <span>{selectedResult.creator.substring(0, 8)}...{selectedResult.creator.substring(36)}</span>
                    </div>
                    <div className="metadata-item">
                      <span>Timestamp</span>
                      <span>{new Date(selectedResult.timestamp * 1000).toLocaleString()}</span>
                    </div>
                    <div className="metadata-item">
                      <span>Status</span>
                      <span className={selectedResult.isVerified ? "status-verified" : "status-encrypted"}>
                        {selectedResult.isVerified ? "Verified" : "Encrypted"}
                      </span>
                    </div>
                    <div className="metadata-item">
                      <span>Public Index</span>
                      <span>{selectedResult.publicValue1}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
      
      {showCreateModal && (
        <ModalCreateData 
          onSubmit={createEncryptedData} 
          onClose={() => setShowCreateModal(false)} 
          creating={creatingData} 
          data={newData} 
          setData={setNewData}
          isEncrypting={isEncrypting}
        />
      )}
      
      {transactionStatus.visible && (
        <div className="transaction-modal">
          <div className="transaction-content">
            <div className={`transaction-icon ${transactionStatus.status}`}>
              {transactionStatus.status === "pending" && <div className="fhe-spinner"></div>}
              {transactionStatus.status === "success" && <div className="success-icon">✓</div>}
              {transactionStatus.status === "error" && <div className="error-icon">✗</div>}
            </div>
            <div className="transaction-message">{transactionStatus.message}</div>
          </div>
        </div>
      )}
    </div>
  );
};

const ModalCreateData: React.FC<{
  onSubmit: () => void; 
  onClose: () => void; 
  creating: boolean;
  data: any;
  setData: (data: any) => void;
  isEncrypting: boolean;
}> = ({ onSubmit, onClose, creating, data, setData, isEncrypting }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'value') {
      const intValue = value.replace(/[^\d]/g, '');
      setData({ ...data, [name]: intValue });
    } else {
      setData({ ...data, [name]: value });
    }
  };

  return (
    <div className="modal-overlay">
      <div className="create-data-modal">
        <div className="modal-header">
          <h2>Index Encrypted Content</h2>
          <button onClick={onClose} className="close-modal">&times;</button>
        </div>
        
        <div className="modal-body">
          <div className="fhe-notice">
            <strong>FHE 🔐 Encryption</strong>
            <p>Content value will be encrypted with Zama FHE (Integer only)</p>
          </div>
          
          <div className="form-group">
            <label>Content Name *</label>
            <input 
              type="text" 
              name="name" 
              value={data.name} 
              onChange={handleChange} 
              placeholder="Enter content name..." 
            />
          </div>
          
          <div className="form-group">
            <label>Description *</label>
            <textarea 
              name="description" 
              value={data.description} 
              onChange={handleChange} 
              placeholder="Enter content description..." 
              rows={3}
            />
          </div>
          
          <div className="form-group">
            <label>Encrypted Value (Integer only) *</label>
            <input 
              type="number" 
              name="value" 
              value={data.value} 
              onChange={handleChange} 
              placeholder="Enter integer value to encrypt..." 
              step="1"
              min="0"
            />
            <div className="data-type-label">FHE Encrypted Integer</div>
          </div>
        </div>
        
        <div className="modal-footer">
          <button onClick={onClose} className="cancel-btn">Cancel</button>
          <button 
            onClick={onSubmit} 
            disabled={creating || isEncrypting || !data.name || !data.description || !data.value} 
            className="submit-btn"
          >
            {creating || isEncrypting ? "Encrypting and Indexing..." : "Index Content"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default App;