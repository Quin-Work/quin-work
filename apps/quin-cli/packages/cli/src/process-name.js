export const CLI_COMMAND_NAME = "quin";
export const CLI_PROCESS_NAME = "quin-cli";
export const setCliProcessTitle = (target = process) => {
    target.title = CLI_PROCESS_NAME;
};
