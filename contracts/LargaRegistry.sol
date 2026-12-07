// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title LargaRegistry
 * @notice Gas-optimized Polygon Layer-2 smart contract for Larga:
 *         - Immutable transportation ticket stamp issuance, boarding, and refunds
 *         - Confirmed geographical destination visit proofs
 *         - Non-transferable (Soulbound) Travel Achievement Badges
 *
 * Ready for deployment on Polygon Amoy Testnet (chainId 80002) or Polygon PoS Mainnet (chainId 137)
 * using Hardhat or Foundry, and consumed in the frontend via Viem.
 */
contract LargaRegistry {
    enum TicketState {
        None,
        Issued,
        Boarded,
        Refunded
    }

    struct TicketStamp {
        address owner;
        bytes32 contentHash;
        uint64 issuedAt;
        uint64 boardedAt;
        uint32 farePhpCentavos;
        TicketState state;
    }

    struct VisitStamp {
        address traveler;
        bytes32 destinationHash;
        uint64 confirmedAt;
    }

    struct BadgeStamp {
        address traveler;
        bytes32 badgeHash;
        uint64 mintedAt;
    }

    mapping(bytes32 => TicketStamp) public tickets;
    mapping(address => mapping(bytes32 => VisitStamp)) public visits;
    mapping(address => mapping(bytes32 => BadgeStamp)) public soulboundBadges;

    event TicketStamped(
        bytes32 indexed ticketHash,
        address indexed owner,
        uint32 farePhpCentavos,
        uint64 timestamp
    );
    event TicketBoarded(bytes32 indexed ticketHash, address indexed owner, uint64 timestamp);
    event TicketRefunded(bytes32 indexed ticketHash, address indexed owner, uint64 timestamp);
    event VisitConfirmed(
        address indexed traveler,
        bytes32 indexed destinationHash,
        uint64 timestamp
    );
    event SoulboundBadgeMinted(
        address indexed traveler,
        bytes32 indexed badgeHash,
        uint64 timestamp
    );

    error TicketAlreadyExists();
    error TicketNotFound();
    error NotTicketOwner();
    error InvalidTicketState();
    error BadgeAlreadyMinted();

    function issueTicketStamp(bytes32 ticketHash, uint32 farePhpCentavos) external {
        if (tickets[ticketHash].state != TicketState.None) revert TicketAlreadyExists();

        uint64 nowTs = uint64(block.timestamp);
        tickets[ticketHash] = TicketStamp({
            owner: msg.sender,
            contentHash: ticketHash,
            issuedAt: nowTs,
            boardedAt: 0,
            farePhpCentavos: farePhpCentavos,
            state: TicketState.Issued
        });

        emit TicketStamped(ticketHash, msg.sender, farePhpCentavos, nowTs);
    }

    function markTicketBoarded(bytes32 ticketHash) external {
        TicketStamp storage t = tickets[ticketHash];
        if (t.state == TicketState.None) revert TicketNotFound();
        if (t.owner != msg.sender) revert NotTicketOwner();
        if (t.state != TicketState.Issued) revert InvalidTicketState();

        uint64 nowTs = uint64(block.timestamp);
        t.state = TicketState.Boarded;
        t.boardedAt = nowTs;

        emit TicketBoarded(ticketHash, msg.sender, nowTs);
    }

    function markTicketRefunded(bytes32 ticketHash) external {
        TicketStamp storage t = tickets[ticketHash];
        if (t.state == TicketState.None) revert TicketNotFound();
        if (t.owner != msg.sender) revert NotTicketOwner();
        if (t.state != TicketState.Issued) revert InvalidTicketState();

        t.state = TicketState.Refunded;
        emit TicketRefunded(ticketHash, msg.sender, uint64(block.timestamp));
    }

    function confirmVisitStamp(bytes32 destinationHash) external {
        uint64 nowTs = uint64(block.timestamp);
        visits[msg.sender][destinationHash] = VisitStamp({
            traveler: msg.sender,
            destinationHash: destinationHash,
            confirmedAt: nowTs
        });

        emit VisitConfirmed(msg.sender, destinationHash, nowTs);
    }

    function mintSoulboundBadge(bytes32 badgeHash) external {
        if (soulboundBadges[msg.sender][badgeHash].mintedAt != 0) revert BadgeAlreadyMinted();

        uint64 nowTs = uint64(block.timestamp);
        soulboundBadges[msg.sender][badgeHash] = BadgeStamp({
            traveler: msg.sender,
            badgeHash: badgeHash,
            mintedAt: nowTs
        });

        emit SoulboundBadgeMinted(msg.sender, badgeHash, nowTs);
    }

    function verifyTicket(bytes32 ticketHash)
        external
        view
        returns (
            bool exists,
            address owner,
            TicketState state,
            uint64 issuedAt,
            uint64 boardedAt
        )
    {
        TicketStamp storage t = tickets[ticketHash];
        return (t.state != TicketState.None, t.owner, t.state, t.issuedAt, t.boardedAt);
    }
}
