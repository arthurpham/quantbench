QL ?= .cache/QuantLib
BUILD ?= .cache/build
SRC ?= $(QL)/ql/pricingengines/blackcalculator.cpp
LIB = errors instruments/payoffs math/errorfunction math/distributions/normaldistribution
FLAGS = -std=c++17 -ffunction-sections -fdata-sections -I$(QL)
.PHONY: probe
probe: $(BUILD)/probe.o $(LIB:%=$(BUILD)/%.o)
	$(CXX) $(FLAGS) -Wl,--gc-sections $(SRC) $^ -o $(BUILD)/probe
$(BUILD)/probe.o: probe.cpp
	mkdir -p $(@D)
	$(CXX) $(FLAGS) -c $< -o $@
$(BUILD)/%.o: $(QL)/ql/%.cpp
	mkdir -p $(@D)
	$(CXX) $(FLAGS) -c $< -o $@
