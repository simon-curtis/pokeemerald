import Base
import ./Model.bend as Model

law cell_0:
  {Model.cell(9, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law cell_1:
  {Model.cell(10, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_1:
  {Model.adjacent(9, 20, 10, 20) == True{} : Bool}

law cell_2:
  {Model.cell(11, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_2:
  {Model.adjacent(10, 20, 11, 20) == True{} : Bool}

law cell_3:
  {Model.cell(12, 20, 32, 26, 12769, 0, False{}) == True{} : Bool}

law step_3:
  {Model.adjacent(11, 20, 12, 20) == True{} : Bool}

law cell_4:
  {Model.cell(12, 19, 32, 26, 12761, 0, False{}) == True{} : Bool}

law step_4:
  {Model.adjacent(12, 20, 12, 19) == True{} : Bool}
