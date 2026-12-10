import { BaseToken, ITransactionOption, BaseContractMethod, Web3SideChainClient } from "@maticnetwork/maticjs";
import { IPlasmaClientConfig } from "../interfaces";

// After the Glamsterdam WithdrawManager upgrade, processExits only starts an exit while
// gasleft() > 800,000 and otherwise returns success without paying, and eth_estimateGas
// finds that cheap path. Without a caller gasLimit, send a fixed 1,100,000 plus 350,000
// for each extra token instead of the estimate.
const PROCESS_EXITS_BASE_GAS = 1100000;
const PROCESS_EXITS_GAS_PER_EXTRA_EXIT = 350000;

export class WithdrawManager extends BaseToken<IPlasmaClientConfig> {

    constructor(client: Web3SideChainClient<IPlasmaClientConfig>, address: string) {
        super(
            {
                isParent: true,
                address: address,
                name: "WithdrawManager"
            },
            client
        );
    }

    withdrawExit(tokens: string | string[], option: ITransactionOption = {}) {
        return this.getContract().then(contract => {
            let method: BaseContractMethod;
            let exitCount = 1;
            if (Array.isArray(tokens)) {
                method = contract.method("processExitsBatch", tokens);
                exitCount = Math.max(tokens.length, 1);
            }
            else {
                method = contract.method("processExits", tokens);
            }
            if (option.gasLimit == null) {
                option = {
                    ...option,
                    gasLimit: PROCESS_EXITS_BASE_GAS + (exitCount - 1) * PROCESS_EXITS_GAS_PER_EXTRA_EXIT
                };
            }
            return this.processWrite(method, option);
        });
    }

}